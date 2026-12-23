/** Where a file belongs. Matches the scopes the backend files uploads under. */
export const SCOPES = {
  countries: 'Countries',
  regions: 'Regions',
  treks: 'Treks',
  tours: 'Tours',
  'travel-info': 'Travel info',
  styles: 'Travel styles',
  blog: 'Blog',
  itinerary: 'Itineraries',
  documents: 'Documents',
  company: 'Company',
  theme: 'Theme',
  general: 'General',
};

export const scopeLabel = (scope) => SCOPES[scope] || scope || 'General';

export const SORTS = {
  newest: 'Newest first',
  oldest: 'Oldest first',
  largest: 'Largest first',
  smallest: 'Smallest first',
  name: 'File name',
};

/** Prefer same-origin /uploads when the API stored an absolute localhost:4000 URL. */
export function displayUrl(url) {
  if (!url) return '';
  return String(url).replace(/^https?:\/\/localhost:4000\/uploads/i, '/uploads');
}

/** Full address to paste elsewhere. */
export function copyableUrl(url) {
  const u = displayUrl(url);
  if (typeof window !== 'undefined' && u.startsWith('/')) return `${window.location.origin}${u}`;
  return u;
}

export function formatBytes(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(n) / Math.log(1024)));
  const v = n / 1024 ** i;
  return `${v >= 100 || i === 0 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
}

export const dimensions = (m) => (m.width && m.height ? `${m.width} × ${m.height}` : '');

export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

/** Only unusual states are worth showing; READY (and old rows that never changed) are normal. */
export const STATUS_NOTE = {
  PROCESSING: { label: 'Processing', tone: 'warning' },
  FAILED: { label: 'Failed', tone: 'danger' },
};
