'use client';

import { useCallback, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { csrfHeadersAsync } from '@/lib/csrf';
import { getAt, setAt, isBlank, MONTHS_FR } from './paths';

/**
 * AI translation (EN -> FR) for schema-driven admin forms.
 *
 * The French copy lives in `formData.translations.fr` and mirrors the English shape, so every
 * translatable field is just a dotted path taken from the form schema (`translate: 'ai'`).
 * Month names are mapped locally; everything else goes through `/api/translate`, which applies the
 * site glossary (Katmandou, mousson, camp de base …) so wording stays consistent.
 */

/** Tabs that hold translatable copy (the gallery and neutral tabs do not). */
export const translatableTabIds = (tabs) => tabs.filter((t) => !t.neutral && t.kind !== 'gallery').map((t) => t.id);

const tabFields = (tab) => (tab.sections || []).flatMap((s) => s.fields);

/** Keep every request well under the API limits (keys / characters per call). */
const MAX_CHARS_PER_REQUEST = 18_000;
const MAX_KEYS_PER_REQUEST = 80;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const frMonths = (list) => (Array.isArray(list) ? list.map((m) => MONTHS_FR[m] || m) : []);
const pickKeys = (obj, keys) => Object.fromEntries(keys.map((k) => [k, obj?.[k] ?? '']));

/** What would be translated for the given tabs. Pure function: easy to test and to count "missing". */
export function prepareTranslation(tabs, formData, tabIds, { overwrite = false } = {}) {
  const items = {}; // sent to the AI
  const direct = {}; // applied locally
  const rowPaths = new Set(); // `items` entries that are row lists (merged by index afterwards)
  const fr = formData?.translations?.fr || {};
  const wanted = (path) => overwrite || isBlank(getAt(fr, path));

  for (const tabId of tabIds) {
    const tab = tabs.find((t) => t.id === tabId);
    if (!tab) continue;
    for (const field of tabFields(tab)) {
      if (!field.translate) continue;
      const en = getAt(formData, field.path);

      if (field.translate === 'months') {
        if (!isBlank(en) && wanted(field.path)) direct[field.path] = frMonths(en);
        continue;
      }
      if (field.translate !== 'ai') continue;

      if (field.type === 'rows') {
        const aiKeys = field.fields.filter((c) => c.translate === 'ai').map((c) => c.key);
        const rows = Array.isArray(en) ? en : [];
        const frRows = Array.isArray(getAt(fr, field.path)) ? getAt(fr, field.path) : [];
        const needsAi = rows.some((r, i) => aiKeys.some((k) => !isBlank(r?.[k]) && (overwrite || isBlank(frRows[i]?.[k]))));
        if (needsAi) {
          items[field.path] = rows.map((r) => pickKeys(r, aiKeys));
          rowPaths.add(field.path);
        }
        // Month chips inside rows (e.g. seasons) are mapped locally.
        field.fields
          .filter((c) => c.translate === 'months')
          .forEach((c) =>
            rows.forEach((r, i) => {
              if (!isBlank(r?.[c.key]) && (overwrite || isBlank(frRows[i]?.[c.key]))) {
                direct[`${field.path}.${i}.${c.key}`] = frMonths(r[c.key]);
              }
            })
          );
        continue;
      }

      if (!isBlank(en) && wanted(field.path)) items[field.path] = en;
    }
  }
  return { items, direct, rowPaths };
}

/** How many French fields on a tab are still empty although the English side has content. */
export function countMissing(tabs, formData, tabId) {
  const { items, direct } = prepareTranslation(tabs, formData, [tabId]);
  return Object.keys(items).length + Object.keys(direct).length;
}

/** Split items into request-sized groups. */
export function chunkItems(items, maxChars = MAX_CHARS_PER_REQUEST, maxKeys = MAX_KEYS_PER_REQUEST) {
  const groups = [];
  let current = {};
  let chars = 0;
  let keys = 0;
  for (const [key, value] of Object.entries(items)) {
    const size = JSON.stringify(value).length;
    if (keys && (chars + size > maxChars || keys >= maxKeys)) {
      groups.push(current);
      current = {};
      chars = 0;
      keys = 0;
    }
    current[key] = value;
    chars += size;
    keys += 1;
  }
  if (keys) groups.push(current);
  return groups;
}

async function requestTranslation(items, context, onRetry) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const res = await fetch('/api/translate', {
      method: 'POST',
      credentials: 'include',
      headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ source: 'en', target: 'fr', context, items }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 429 && attempt === 0) {
      onRetry?.();
      await sleep(12_000);
      continue;
    }
    if (!res.ok || !data.success) {
      throw new Error(data.error || data.message || `Translation failed (${res.status})`);
    }
    return data;
  }
  throw new Error('The AI service is busy. Please try again in a minute.');
}

/**
 * `useSchemaTranslation({ tabs, formData, setFormData, context })`
 * `context` is a short sentence that tells the model what it is translating.
 */
export default function useSchemaTranslation({ tabs, formData, setFormData, context }) {
  const [busyTab, setBusyTab] = useState(null); // tab id | 'all' | null
  const tabIdsAll = useMemo(() => translatableTabIds(tabs), [tabs]);

  const run = useCallback(
    async (tabIds, { overwrite = false } = {}) => {
      const scope = tabIds.length > 1 ? 'all' : tabIds[0];
      const plan = prepareTranslation(tabs, formData, tabIds, { overwrite });
      const itemCount = Object.keys(plan.items).length;
      const directCount = Object.keys(plan.direct).length;

      if (!itemCount && !directCount) {
        toast(
          overwrite
            ? 'Nothing to translate: the English fields are empty.'
            : 'Nothing to translate. Fill in the English fields first, or every French field is already filled.'
        );
        return;
      }

      setBusyTab(scope);
      const toastId = toast.loading(itemCount ? 'Translating with AI…' : 'Copying fields…');
      const applied = { ...plan.direct };
      const failed = [];
      let firstError = null;

      try {
        const groups = chunkItems(plan.items);

        for (const group of groups) {
          try {
            const data = await requestTranslation(group, context, () =>
              toast.loading('The AI is busy, retrying in a few seconds…', { id: toastId })
            );
            const bad = new Set(data.stats?.failed || []);
            for (const [path, value] of Object.entries(data.translations || {})) {
              if (bad.has(path) || isBlank(value)) failed.push(path);
              else applied[path] = Array.isArray(value) && !plan.rowPaths.has(path) ? value.filter((v) => !isBlank(v)) : value;
            }
          } catch (err) {
            firstError ||= err;
            failed.push(...Object.keys(group));
          }
        }

        const appliedCount = Object.keys(applied).length;
        if (appliedCount) {
          setFormData((prev) => {
            let next = prev;
            // Row lists first, so month chips mapped locally inside rows (`seasons.0.months`) land on top.
            const entries = Object.entries(applied).sort(
              ([a], [b]) => Number(plan.rowPaths.has(b)) - Number(plan.rowPaths.has(a))
            );
            for (const [path, value] of entries) {
              let toWrite = value;
              if (plan.rowPaths.has(path)) {
                // Merge translated columns into the existing French rows (keep what the editor already wrote).
                const current = getAt(next, `translations.fr.${path}`);
                const existing = Array.isArray(current) ? current : [];
                toWrite = value.map((row, i) => {
                  const keep = overwrite ? {} : Object.fromEntries(Object.entries(existing[i] || {}).filter(([, v]) => !isBlank(v)));
                  return { ...row, ...keep };
                });
              }
              next = setAt(next, `translations.fr.${path}`, toWrite);
            }
            return next;
          });
        }

        toast.dismiss(toastId);
        if (appliedCount === 0 && firstError) {
          toast.error(firstError.message || 'Translation failed');
        } else if (failed.length) {
          toast.error(
            `${appliedCount} field${appliedCount === 1 ? '' : 's'} translated, ${failed.length} failed. Run it again to retry the missing ones.`
          );
        } else {
          toast.success(`${appliedCount} field${appliedCount === 1 ? '' : 's'} translated. Review the French text before saving.`);
        }
      } catch (err) {
        toast.dismiss(toastId);
        toast.error(err.message || 'Translation failed');
      } finally {
        setBusyTab(null);
      }
    },
    [tabs, formData, setFormData, context]
  );

  return useMemo(
    () => ({
      busyTab,
      translateTab: (tab, opts) => run([tab], opts),
      translateAll: (opts) => run(tabIdsAll, opts),
    }),
    [busyTab, run, tabIdsAll]
  );
}
