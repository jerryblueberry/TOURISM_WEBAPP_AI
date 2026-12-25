import { getAt, isBlank, setAt } from './paths';

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * Put an AI draft onto one form.
 * Empty fields are filled. On a new trek, fields still equal to the form
 * defaults are filled too. Saved text on an edit page stays unless `overwrite`
 * is set. Anything the editor already changed is kept unless `overwrite`.
 * `fillFlags` lets an empty tab take checkbox drafts, because an unchecked box
 * is otherwise treated as a saved answer.
 */
export function applyFilledFields(formData, fields, { overwrite = false, baseline, cascade, replaceDefaults = false, fillFlags = false } = {}) {
  let next = formData;
  let filled = 0;

  const entries = Object.entries(fields || {});
  // Country first so a region chosen in the same draft is not cleared afterwards.
  entries.sort(([a], [b]) => (a === 'countryId' ? -1 : b === 'countryId' ? 1 : 0));

  for (const [path, value] of entries) {
    if (value === undefined || value === null || value === '') continue;
    const current = getAt(next, path);
    const start = baseline ? getAt(baseline, path) : undefined;
    const unchecked = fillFlags && current === false && typeof value === 'boolean';
    const untouched = isBlank(current) || unchecked || (replaceDefaults && baseline && same(current, start));
    if (!overwrite && !untouched) continue;
    if (same(current, value)) continue;
    const prev = next;
    next = setAt(next, path, value);
    if (cascade) next = cascade(prev, next, path);
    filled += 1;
  }

  return { data: next, filled };
}
