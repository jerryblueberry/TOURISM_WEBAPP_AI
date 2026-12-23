import { getAt, setAt, isBlank, mergeDefaults, normalizeMonths, newRow } from './paths';

/**
 * Turns a list of tabs (sections of fields) into everything a schema-driven admin form needs:
 * the empty form, API <-> form conversion, and "which tab owns this error".
 *
 * Field types
 *   text | textarea | number | select | checkbox | list (string[]) | months (month chips)
 *   rows (array of objects described by `fields`) | image | ref / country (select from `refs`)
 *   multiselect (chips from `refs`) | gallery (handled by the form) | images (several photos) | file (one PDF)
 *   datetime (ISO string) | custom (`component` rendered with the whole form; never stored by itself)
 *
 * `translate`
 *   'ai'     sent to /api/translate (EN -> FR) and editable on the FR side
 *   'months' month names mapped to French without calling the AI
 *   (omitted) language-neutral: shown on the EN side only
 */

const FIELD_DEFAULTS = {
  text: '',
  textarea: '',
  number: '',
  select: '',
  checkbox: false,
  list: [],
  months: [],
  rows: [],
  multiselect: [],
  image: '',
  images: [],
  file: { url: '', publicId: '', name: '', size: 0, format: 'pdf', folder: '', resourceType: 'raw' },
  country: '',
  ref: '',
  datetime: '',
};

const stripNulls = (value) => {
  if (Array.isArray(value)) return value.filter((v) => v !== null && v !== undefined).map(stripNulls);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, v]) => v !== null && v !== undefined)
        .map(([k, v]) => [k, stripNulls(v)])
    );
  }
  return value;
};

const trimStrings = (value) => {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return value.map(trimStrings);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, trimStrings(v)]));
  }
  return value;
};

/** Remove blank list entries and fully-blank rows so the database never stores empty cards. */
const dropBlankRows = (value) => (Array.isArray(value) ? value.filter((v) => !isBlank(v)) : value);

/**
 * @param {object}   options
 * @param {Array}    options.tabs                 tab definitions
 * @param {Function} [options.defaultFor]         (field) => default value, or undefined to use the type default
 * @param {Function} [options.extras]             () => extra initial keys (e.g. `{ gallery: [] }`)
 * @param {Function} [options.fromApi]            (merged, source) => merged, after the generic conversion
 * @param {Function} [options.toApi]              (payload, formData) => payload, after the generic conversion
 * @param {Function} [options.normalizeRow]       (field, row) => row, extra clean-up for `rows` fields
 */
export default function createSchemaEngine({ tabs, defaultFor, extras, fromApi, toApi, normalizeRow }) {
  const tabFields = (tab) => (tab.sections || []).flatMap((s) => s.fields);
  const allFields = () => tabs.flatMap(tabFields);
  const tabById = Object.fromEntries(tabs.map((t) => [t.id, t]));

  const defaultOf = (field) => {
    const custom = defaultFor?.(field);
    if (custom !== undefined) return custom;
    const v = FIELD_DEFAULTS[field.type];
    return Array.isArray(v) ? [] : v;
  };

  function buildInitialData() {
    let data = { translations: { fr: {} }, ...(extras ? extras() : {}) };
    for (const field of allFields()) {
      if (field.type === 'gallery' || field.type === 'custom') continue;
      data = setAt(data, field.path, defaultOf(field));
    }
    return data;
  }

  /** Normalise one `rows` list: legacy plain strings become `{ name }`, every row gets every column. */
  function normalizeRows(field, list) {
    return (Array.isArray(list) ? list : [])
      .filter((r) => r !== null && r !== undefined && r !== '')
      .map((r) => {
        let row = { ...newRow(field), ...(typeof r === 'string' ? { [field.stringKey || 'name']: r } : r) };
        for (const sub of field.fields) if (sub.type === 'months') row[sub.key] = normalizeMonths(row[sub.key]);
        if (normalizeRow) row = normalizeRow(field, row);
        return row;
      });
  }

  /** API document -> form state with the exact shape the form expects. */
  function buildFormData(source) {
    let merged = mergeDefaults(buildInitialData(), source || {});
    for (const field of allFields()) {
      if (field.type === 'months') merged = setAt(merged, field.path, normalizeMonths(getAt(source || {}, field.path)));
      if (field.type === 'rows') merged = setAt(merged, field.path, normalizeRows(field, getAt(source || {}, field.path)));
    }
    const fr = source?.translations?.fr;
    merged.translations = { ...(source?.translations || {}), fr: fr && typeof fr === 'object' ? fr : {} };
    return fromApi ? fromApi(merged, source || {}) : merged;
  }

  /** Form state -> request body. Only fields the form owns are sent. */
  function toPayload(formData) {
    let payload = {};
    const paths = new Set(allFields().filter((x) => x.type !== 'gallery' && x.type !== 'custom').map((x) => x.path));
    for (const path of paths) payload = setAt(payload, path, getAt(formData, path));

    for (const field of allFields()) {
      if (field.type === 'list' || field.type === 'rows') {
        payload = setAt(payload, field.path, dropBlankRows(getAt(payload, field.path)));
      }
    }
    payload.translations = { fr: formData.translations?.fr || {} };
    if (toApi) payload = toApi(payload, formData);
    return stripNulls(trimStrings(payload));
  }

  /** Which tab owns a field path (used to jump to the first error). */
  function tabOfPath(path) {
    for (const tab of tabs) {
      if (tabFields(tab).some((x) => x.path === path || path.startsWith(`${x.path}.`))) return tab.id;
    }
    return tabs[0]?.id;
  }

  return { tabs, tabById, tabFields, allFields, buildInitialData, buildFormData, toPayload, tabOfPath, newRow };
}
