import path from 'path';

/**
 * Upload folder layout (the single place that decides where files live on disk).
 *
 *   <scope>/<entity-slug>[/<kind>]/<uuid>.<ext>     e.g. treks/everest-base-camp/gallery/…
 *   <scope>/<yyyy-mm>/<uuid>.<ext>                   when no entity is known yet (e.g. countries/2026-12/…)
 *
 * Why: every file belongs to one scope and (usually) one entity, so cleaning up a deleted trek, or
 * moving the whole `uploads` folder to another disk / bucket, is a folder operation, not a DB hunt.
 */

/** Top-level folders. Anything else is filed under `general/` so the root never fills with junk. */
export const MEDIA_SCOPES = [
  'countries',
  'regions',
  'tours',
  'treks',
  'travel-info',
  'styles',
  'blog',
  'itinerary',
  'documents',
  'company',
  'theme',
  'general',
];

/** Old / alternative names (the admin used several) mapped to the canonical scope. */
const SCOPE_ALIASES = {
  country: 'countries',
  region: 'regions',
  tour: 'tours',
  trek: 'treks',
  travelinfo: 'travel-info',
  travel: 'travel-info',
  'travel-styles': 'styles',
  travelstyle: 'styles',
  style: 'styles',
  blogs: 'blog',
  itineraries: 'itinerary',
  pdf: 'documents',
  docs: 'documents',
};

/** Legacy prefix every older component put in front of its folder. */
const LEGACY_PREFIX = /^\s*sushil[\s_-]*project\s*[/\\]+/i;

const MAX_SEGMENTS = 4;
const MAX_SEGMENT_LENGTH = 60;

export function slugSegment(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_SEGMENT_LENGTH)
    .replace(/-+$/g, '');
}

/**
 * Turns whatever the client sent as `folder` into a safe, canonical, slash-separated folder
 * (`"Sushil Project/Countries/Nepal"` → `"countries/nepal"`). Never contains `..`, empty parts or
 * unsafe characters, so it is safe to use as a path and as a DB filter.
 */
export function normalizeFolder(input) {
  const raw = String(input ?? '').replace(LEGACY_PREFIX, '');
  const parts = raw
    .split(/[/\\]+/)
    .map(slugSegment)
    .filter(Boolean);
  if (!parts.length) return 'general';

  const first = SCOPE_ALIASES[parts[0]] || parts[0];
  const rest = parts.slice(1);
  const scoped = MEDIA_SCOPES.includes(first) ? [first, ...rest] : ['general', first, ...rest];
  return scoped.slice(0, MAX_SEGMENTS).join('/');
}

export function scopeOf(folder) {
  return normalizeFolder(folder).split('/')[0];
}

function yyyyMm(d = new Date()) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Relative storage path (posix) for a new file. */
export function buildMediaPath({ folder, id, ext, now = new Date() }) {
  const normalized = normalizeFolder(folder);
  const hasEntity = normalized.split('/').length > 1;
  const dir = hasEntity ? normalized : `${normalized}/${yyyyMm(now)}`;
  return path.posix.join(dir, `${id}${ext}`);
}

/** Guards against `..`, absolute paths and odd separators in anything that reaches the disk. */
export function isSafeRelativePath(p) {
  if (!p || typeof p !== 'string') return false;
  if (p.includes('\0') || p.includes('\\')) return false;
  const normalized = path.posix.normalize(p);
  return !normalized.startsWith('/') && !normalized.startsWith('..') && !normalized.split('/').includes('..');
}
