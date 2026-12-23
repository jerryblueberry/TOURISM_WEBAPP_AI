/** Small, dependency-free helpers shared by the region form, translation hook and tests. */

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const MONTHS_FR = {
  January: 'Janvier',
  February: 'Février',
  March: 'Mars',
  April: 'Avril',
  May: 'Mai',
  June: 'Juin',
  July: 'Juillet',
  August: 'Août',
  September: 'Septembre',
  October: 'Octobre',
  November: 'Novembre',
  December: 'Décembre',
};

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function getAt(obj, path) {
  return String(path)
    .split('.')
    .reduce((acc, key) => (acc !== undefined && acc !== null ? acc[key] : undefined), obj);
}

/** Immutable set of `a.b.0.c`; numeric segments create arrays so rows keep their shape. */
export function setAt(source, path, value) {
  const keys = String(path).split('.');
  const clone = (v, nextKey) => {
    if (Array.isArray(v)) return [...v];
    if (isObject(v)) return { ...v };
    return /^\d+$/.test(nextKey ?? '') ? [] : {};
  };
  const root = clone(source, keys[0]);
  let node = root;
  keys.forEach((key, i) => {
    if (i === keys.length - 1) {
      node[key] = value;
      return;
    }
    node[key] = clone(node[key], keys[i + 1]);
    node = node[key];
  });
  return root;
}

export function isBlank(value) {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (typeof value === 'number' || typeof value === 'boolean') return false;
  if (Array.isArray(value)) return value.every(isBlank);
  if (isObject(value)) return Object.values(value).every(isBlank);
  return false;
}

/** A blank row for a `rows` field: every column gets its default (months and lists start empty). */
export function newRow(field) {
  const row = {};
  for (const sub of field.fields) {
    row[sub.key] = sub.default ?? (sub.type === 'months' || sub.type === 'list' ? [] : sub.type === 'checkbox' ? false : '');
  }
  return row;
}

export const sanitizeSlug = (v) =>
  String(v).toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-{2,}/g, '-');

export const slugify = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

/** Fill `defaults` with whatever the server sent, keeping the defaults' shape (and dropping nulls). */
export function mergeDefaults(defaults, incoming) {
  if (Array.isArray(defaults)) return Array.isArray(incoming) ? incoming.filter((v) => v !== null && v !== undefined) : defaults;
  if (isObject(defaults)) {
    const src = isObject(incoming) ? incoming : {};
    const out = {};
    for (const key of Object.keys(defaults)) out[key] = mergeDefaults(defaults[key], src[key]);
    return out;
  }
  return incoming === undefined || incoming === null ? defaults : incoming;
}

/** Month numbers / short names -> full English names (matches the API). */
export function normalizeMonths(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const raw of list) {
    let name = null;
    if (typeof raw === 'number' || /^\d{1,2}$/.test(String(raw).trim())) name = MONTHS[Number(raw) - 1] || null;
    else if (String(raw).trim()) {
      const key = String(raw).trim().slice(0, 3).toLowerCase();
      name = MONTHS.find((m) => m.slice(0, 3).toLowerCase() === key) || String(raw).trim();
    }
    if (name && !out.includes(name)) out.push(name);
  }
  return out;
}
