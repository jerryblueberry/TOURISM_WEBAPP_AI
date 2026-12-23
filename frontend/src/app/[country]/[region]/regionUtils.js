/**
 * Pure helpers for the public region page (safe for server and client code).
 */

const EN_MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const FR_MONTHS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];

const plain = (s) =>
  String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();

/** 0-11 for "March", "Mars", 3 or "3"; -1 when unknown. */
export function monthIndex(value) {
  if (typeof value === 'number' && value >= 1 && value <= 12) return value - 1;
  const s = plain(value);
  if (/^\d{1,2}$/.test(s)) {
    const n = Number(s);
    return n >= 1 && n <= 12 ? n - 1 : -1;
  }
  let i = EN_MONTHS.indexOf(s);
  if (i < 0) i = FR_MONTHS.indexOf(s);
  if (i < 0) i = EN_MONTHS.findIndex((m) => m.slice(0, 3) === s.slice(0, 3) && s.length >= 3);
  return i;
}

/**
 * Compact month summary: ["March","April","May","October","November"] -> "Mar–May, Oct–Nov".
 * Falls back to the raw list when a name cannot be understood.
 */
export function formatMonthRanges(months, locale = 'en-US') {
  const list = Array.isArray(months) ? months.filter((m) => m !== undefined && m !== null && m !== '') : [];
  if (list.length === 0) return '';
  const idx = list.map(monthIndex);
  if (idx.some((i) => i < 0)) return list.join(', ');

  const sorted = [...new Set(idx)].sort((a, b) => a - b);
  const short = (i) =>
    new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' })
      .format(new Date(Date.UTC(2024, i, 1)))
      .replace(/\.$/, '');

  const ranges = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (const i of sorted.slice(1)) {
    if (i === prev + 1) {
      prev = i;
      continue;
    }
    ranges.push([start, prev]);
    start = prev = i;
  }
  ranges.push([start, prev]);

  return ranges
    .map(([a, b]) => (a === b ? short(a) : b === a + 1 ? `${short(a)}, ${short(b)}` : `${short(a)}–${short(b)}`))
    .join(', ');
}

/** "very-high" -> "veryHigh" (translation keys). */
export const camelKey = (value) => String(value).replace(/[-_\s]+(\w)/g, (_, ch) => ch.toUpperCase());

/** One short sentence for hero copy when no short description exists. */
export function clip(text, max = 180) {
  const s = String(text || '').trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '));
  return stop > 60 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(' ')).trim()}…`;
}
