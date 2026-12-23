'use client';

import { useCallback, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { csrfHeadersAsync } from '@/lib/csrf';

/**
 * AI translation (EN -> FR) for the country form.
 *
 * The French copy lives in `formData.translations.fr`, which mirrors the English shape, so each
 * translatable field is just a dotted path. Paths are grouped by form tab so the admin can
 * translate one tab at a time or everything at once. Non-linguistic values (codes, URLs, symbols,
 * flags) are copied across without calling the AI.
 */

const SAFETY_LABELS = {
  'very-safe': 'Very Safe',
  safe: 'Safe',
  moderate: 'Moderate',
  caution: 'Caution Required',
  'high-risk': 'High Risk',
};
const DIFFICULTY_LABELS = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
  expert: 'Expert',
};
const DRIVING_FR = { left: 'Conduite à gauche', right: 'Conduite à droite' };

/** AI = sent to the model; COPY = copied verbatim; custom entries handled in `prepare`. */
const TAB_FIELDS = {
  basic: {
    ai: ['name', 'description', 'shortDescription'],
    copy: ['code', 'flag', 'videoUrl', 'brochureUrl'],
  },
  geographic: {
    ai: ['capital', 'continent', 'borders', 'topography.highestPeak', 'topography.lowestPoint'],
    unit: ['topography.highestElevation', 'topography.lowestElevation'],
  },
  travel: {
    ai: ['currency', 'timezone', 'language', 'officialLanguages', 'visaTypes', 'vaccinations'],
    copy: ['currencySymbol', 'callingCode', 'internetTLD'],
    mapped: { drivingSide: DRIVING_FR },
  },
  climate: { ai: ['climate', 'bestMonths', 'seasons'] },
  culture: {
    ai: [
      'religion',
      'ethnicGroups',
      'culture.food.cuisine',
      'culture.food.popularDishes',
      'culture.traditions',
      'culture.festivals',
      'culture.etiquette',
      'culture.dressCode',
    ],
  },
  safety: {
    ai: ['safety.medicalFacilities', 'safety.concerns', 'safety.healthRisks', 'safety.emergencyNumbers'],
    labelled: { 'safety.level': SAFETY_LABELS },
  },
  trekking: {
    ai: [
      'trekking.guides.certification',
      'trekking.permits',
      'trekking.equipment.essential',
      'trekking.equipment.recommended',
      'trekking.equipment.available',
    ],
    labelled: { 'trekking.difficulty': DIFFICULTY_LABELS },
  },
  content: {
    ai: [
      'content.overview',
      'content.history',
      'content.geography',
      'content.wildlife',
      'content.adventure',
      'content.travelTips',
      'content.highlights',
      'content.attractions',
      'content.faqs',
    ],
  },
  seo: { ai: ['meta.seoTitle', 'meta.seoDescription', 'meta.keywords', 'tags'] },
};

export const TRANSLATABLE_TABS = Object.keys(TAB_FIELDS);

const getAt = (obj, path) =>
  path.split('.').reduce((acc, key) => (acc !== undefined && acc !== null ? acc[key] : undefined), obj);

const setAt = (source, path, value) => {
  const keys = path.split('.');
  const clone = (v) => (Array.isArray(v) ? [...v] : v && typeof v === 'object' ? { ...v } : v ?? {});
  const result = clone(source);
  let cur = result;
  keys.forEach((key, i) => {
    if (i === keys.length - 1) {
      cur[key] = value;
      return;
    }
    cur[key] = clone(cur[key]);
    cur = cur[key];
  });
  return result;
};

export function isBlank(value) {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (typeof value === 'number') return false;
  if (Array.isArray(value)) return value.every(isBlank);
  if (typeof value === 'object') return Object.values(value).every(isBlank);
  return false;
}

const slugify = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

/** Remove empty rows from translated lists so the form does not get blank cards. */
const tidy = (value) => {
  if (!Array.isArray(value)) return value;
  return value.filter((v) => !isBlank(v));
};

/**
 * Work out what to translate for the given tabs.
 * Returns { items, direct } where `items` goes to the API and `direct` is applied locally.
 */
export function prepareTranslation(formData, tabIds, { overwrite = false } = {}) {
  const items = {};
  const direct = {};
  const wanted = (path) => overwrite || isBlank(getAt(formData?.translations?.fr || {}, path));

  for (const tab of tabIds) {
    const cfg = TAB_FIELDS[tab];
    if (!cfg) continue;

    for (const path of cfg.ai || []) {
      const en = getAt(formData, path);
      if (!isBlank(en) && wanted(path)) items[path] = en;
    }
    for (const path of cfg.copy || []) {
      const en = getAt(formData, path);
      if (!isBlank(en) && wanted(path)) direct[path] = en;
    }
    for (const path of cfg.unit || []) {
      const en = getAt(formData, path);
      if (!isBlank(en) && wanted(path)) direct[path] = `${en} m`;
    }
    for (const [path, map] of Object.entries(cfg.mapped || {})) {
      const en = getAt(formData, path);
      if (map[en] && wanted(path)) direct[path] = map[en];
    }
    for (const [path, labels] of Object.entries(cfg.labelled || {})) {
      const en = getAt(formData, path);
      if (labels[en] && wanted(path)) items[path] = labels[en];
    }
  }
  return { items, direct };
}

/** How many French fields on a tab are still empty although the English side has content. */
export function countMissing(formData, tabId) {
  const { items, direct } = prepareTranslation(formData, [tabId]);
  return Object.keys(items).length + Object.keys(direct).length;
}

export default function useCountryTranslation({ formData, setFormData, onDone }) {
  const [busyTab, setBusyTab] = useState(null); // tab id | 'all' | null

  const run = useCallback(
    async (tabIds, { overwrite = false } = {}) => {
      const scope = tabIds.length > 1 ? 'all' : tabIds[0];
      // One plan per tab: each tab is its own API request, so a big country never hits payload limits.
      const plans = tabIds
        .map((tab) => ({ tab, ...prepareTranslation(formData, [tab], { overwrite }) }))
        .filter((p) => Object.keys(p.items).length || Object.keys(p.direct).length);

      if (plans.length === 0) {
        toast(
          overwrite
            ? 'Nothing to translate: the English fields are empty.'
            : 'Nothing to translate. Fill in the English fields first, or every French field is already filled.'
        );
        return;
      }

      setBusyTab(scope);
      const needsAi = plans.some((p) => Object.keys(p.items).length);
      const toastId = toast.loading(needsAi ? 'Translating with AI…' : 'Copying fields…');
      try {
        const applied = {};
        const failed = [];

        for (const plan of plans) {
          Object.assign(applied, plan.direct);
          if (!Object.keys(plan.items).length) continue;

          const res = await fetch('/api/translate', {
            method: 'POST',
            credentials: 'include',
            headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({
              source: 'en',
              target: 'fr',
              context: `Country profile for ${formData.name || 'a Himalayan destination'}`,
              items: plan.items,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.success) {
            // Keep what earlier tabs produced; report this one.
            failed.push(...Object.keys(plan.items));
            if (plans.length === 1) throw new Error(data.error || data.message || `Translation failed (${res.status})`);
            continue;
          }
          const bad = new Set(data.stats?.failed || []);
          for (const [path, value] of Object.entries(data.translations || {})) {
            if (bad.has(path) || isBlank(value)) {
              failed.push(path);
              continue;
            }
            applied[path] = tidy(value);
          }
        }

        // The French slug follows the French name (only when the slug is being filled).
        const slugWanted =
          tabIds.includes('basic') && (overwrite || isBlank(formData?.translations?.fr?.slug));
        const frName = applied.name ?? (overwrite ? undefined : formData?.translations?.fr?.name);
        if (slugWanted && frName) applied.slug = slugify(frName);

        if (Object.keys(applied).length) {
          setFormData((prev) => {
            let next = prev;
            for (const [path, value] of Object.entries(applied)) {
              next = setAt(next, `translations.fr.${path}`, value);
            }
            return next;
          });
        }

        const count = Object.keys(applied).length;
        toast.dismiss(toastId);
        if (failed.length) {
          toast.error(
            `${count} field${count === 1 ? '' : 's'} translated, ${failed.length} failed. Run it again to retry the missing ones.`
          );
        } else {
          toast.success(
            `${count} field${count === 1 ? '' : 's'} translated. Review the French text before saving.`
          );
        }
        onDone?.({ count, failed });
      } catch (err) {
        toast.dismiss(toastId);
        toast.error(err.message || 'Translation failed');
      } finally {
        setBusyTab(null);
      }
    },
    [formData, setFormData, onDone]
  );

  return useMemo(
    () => ({
      busyTab,
      translateTab: (tab, opts) => run([tab], opts),
      translateAll: (opts) => run(TRANSLATABLE_TABS, opts),
    }),
    [busyTab, run]
  );
}
