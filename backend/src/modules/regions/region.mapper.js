import { mergeTrekMedia, trekMediaErrors } from '@tourism/shared';
import { AppError } from '../../lib/errors.js';

/**
 * Region <-> database mapping.
 *
 * The admin form edits a rich document (geography, access, climate, trekking, culture, nature,
 * SEO…) but the `Region` table has only a few real columns. Everything else lives in JSON:
 *
 *   columns            name, slug, countryId, countryName, image, gallery, status, visible,
 *                      featured, meta, translations
 *   content (JSON)     the long-form copy the public page reads (`overview`, `history`, `tips` …)
 *                      + a few flat keys other modules read directly (see FLAT_KEYS)
 *                      + `content.mediaDisplay` = how the gallery photos look on the public page
 *                      + `content.details` = every other form field (see DETAIL_KEYS)
 *
 * `flattenRegion` reverses this so the admin form and the public pages see one flat document.
 * Rows written by the old mapper (keys at the top level of `content`) are still read correctly and
 * are migrated to `content.details` the next time they are saved.
 */

/** Flat keys that other modules (menu, search, chatbot ingest) read straight from `content`. */
export const FLAT_KEYS = ['shortDescription', 'description', 'climate', 'bestMonths', 'accessibility', 'altitude'];

/** Form fields without their own column: stored under `content.details`. */
export const DETAIL_KEYS = [
  'videoUrl',
  'panoramaUrl',
  'coordinates',
  'area',
  'boundaries',
  'topography',
  'roadAccess',
  'accessPoints',
  'publicTransport',
  'travelTime',
  'weather',
  'seasons',
  'trekking',
  'accommodation',
  'facilities',
  'culture',
  'communities',
  'naturalFeatures',
  'wildlife',
  'flora',
  'activities',
  'attractions',
  'touristFlow',
  'externalLinks',
  'customFields',
  'tags',
  'priority',
  'order',
  'contentStatus',
];

/** Keys the previous mapper stored at the top level of `content` (safe to read as a fallback). */
const LEGACY_TOP_LEVEL = [
  'videoUrl',
  'panoramaUrl',
  'coordinates',
  'area',
  'boundaries',
  'topography',
  'roadAccess',
  'accessPoints',
  'publicTransport',
  'travelTime',
  'weather',
  'seasons',
  'tags',
];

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

/** Upper bound for the JSON document so a runaway client cannot bloat a row. */
export const MAX_CONTENT_BYTES = 600_000;

/* ------------------------------ helpers ------------------------------ */

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const asObject = (v) => (isPlainObject(v) ? v : {});
const pick = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));

/** Recursively merge objects; arrays and primitives from `patch` replace. */
export function deepMerge(base, patch) {
  if (!isPlainObject(base)) return isPlainObject(patch) ? { ...patch } : patch;
  if (!isPlainObject(patch)) return patch === undefined ? base : patch;
  const out = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    out[key] = isPlainObject(value) && isPlainObject(out[key]) ? deepMerge(out[key], value) : value;
  }
  return out;
}

const STATUS_ALIASES = {
  active: 'PUBLISHED',
  published: 'PUBLISHED',
  inactive: 'DRAFT',
  draft: 'DRAFT',
  scheduled: 'SCHEDULED',
  archived: 'ARCHIVED',
};

/** Accepts DB enum values and the legacy lowercase labels the old form used. */
export function normalizeStatus(value) {
  if (value === undefined || value === null || value === '') return undefined;
  const mapped = STATUS_ALIASES[String(value).trim().toLowerCase()];
  if (!mapped) {
    throw new AppError('Invalid status. Use Published, Draft or Archived.', 400, {
      fields: { status: 'Invalid status. Use Published, Draft or Archived.' },
    });
  }
  return mapped;
}

/** Month numbers (1-12), short names ("Mar") and full names all become full English month names. */
export function normalizeMonths(value) {
  if (!Array.isArray(value)) return [];
  const out = [];
  for (const raw of value) {
    let name = null;
    if (typeof raw === 'number' || (typeof raw === 'string' && /^\d{1,2}$/.test(raw.trim()))) {
      name = MONTHS[Number(raw) - 1] || null;
    } else if (typeof raw === 'string' && raw.trim()) {
      const key = raw.trim().slice(0, 3).toLowerCase();
      name = MONTHS.find((m) => m.slice(0, 3).toLowerCase() === key) || raw.trim();
    }
    if (name && !out.includes(name)) out.push(name);
  }
  return out;
}

const slugFromName = (name) =>
  String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

/* ------------------------------ validation ------------------------------ */

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const isBlank = (v) => v === undefined || v === null || v === '';
const isHttpUrl = (v) => {
  try {
    const u = new URL(String(v));
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

/** Validate the merged region document. Returns `{ field: message }` (empty when valid). */
export function validateRegion({ name, slug, countryId, details, meta }, { isCreate }) {
  const errors = {};

  if (!String(name || '').trim()) errors.name = 'Region name is required';
  else if (String(name).trim().length > 120) errors.name = 'Region name must be 120 characters or fewer';

  if (!String(slug || '').trim()) errors.slug = 'URL slug is required';
  else if (String(slug).length > 120) errors.slug = 'URL slug must be 120 characters or fewer';
  else if (!SLUG_RE.test(slug)) {
    errors.slug = 'URL slug can only use lowercase letters, numbers and single hyphens';
  }

  if (isCreate && !countryId) errors.countryId = 'Choose the country this region belongs to';

  const coords = asObject(details.coordinates);
  if (!isBlank(coords.lat) && !(Number.isFinite(Number(coords.lat)) && Math.abs(Number(coords.lat)) <= 90)) {
    errors['coordinates.lat'] = 'Latitude must be a number between -90 and 90';
  }
  if (!isBlank(coords.lng) && !(Number.isFinite(Number(coords.lng)) && Math.abs(Number(coords.lng)) <= 180)) {
    errors['coordinates.lng'] = 'Longitude must be a number between -180 and 180';
  }

  if (!isBlank(details.area) && !(Number.isFinite(Number(details.area)) && Number(details.area) >= 0)) {
    errors.area = 'Area must be a positive number (km²)';
  }

  const alt = asObject(details.altitude);
  for (const key of ['min', 'max', 'average']) {
    if (!isBlank(alt[key]) && !(Number.isFinite(Number(alt[key])) && Number(alt[key]) >= -500 && Number(alt[key]) <= 9000)) {
      errors[`altitude.${key}`] = 'Altitude must be a number of metres between -500 and 9000';
    }
  }
  if (
    !errors['altitude.min'] &&
    !errors['altitude.max'] &&
    !isBlank(alt.min) &&
    !isBlank(alt.max) &&
    Number(alt.min) > Number(alt.max)
  ) {
    errors['altitude.max'] = 'Highest altitude must be greater than or equal to the lowest';
  }

  const urlFields = {
    videoUrl: details.videoUrl,
    panoramaUrl: details.panoramaUrl,
    'meta.canonicalUrl': asObject(meta).canonicalUrl,
    'meta.ogImage': asObject(meta).ogImage,
    ...Object.fromEntries(
      Object.entries(asObject(details.externalLinks)).map(([k, v]) => [`externalLinks.${k}`, v])
    ),
  };
  for (const [field, value] of Object.entries(urlFields)) {
    if (!isBlank(value) && !isHttpUrl(value)) errors[field] = 'Enter a full link starting with http:// or https://';
  }

  const m = asObject(meta);
  if (typeof m.seoTitle === 'string' && m.seoTitle.length > 120) {
    errors['meta.seoTitle'] = 'SEO title must be 120 characters or fewer';
  }
  if (typeof m.seoDescription === 'string' && m.seoDescription.length > 320) {
    errors['meta.seoDescription'] = 'SEO description must be 320 characters or fewer';
  }

  return errors;
}

function fail(errors) {
  const message = [...new Set(Object.values(errors))].join('. ');
  return new AppError(message || 'Invalid region data', 400, { fields: errors });
}

/* ------------------------------ write ------------------------------ */

const numeric = (v) => (isBlank(v) ? '' : Number.isFinite(Number(v)) ? Number(v) : v);

/** Store numeric inputs as numbers (the browser sends strings) so the public site can format them. */
function coerceNumbers(details) {
  const out = { ...details };
  if (isPlainObject(out.coordinates)) {
    out.coordinates = { ...out.coordinates, lat: numeric(out.coordinates.lat), lng: numeric(out.coordinates.lng) };
  }
  if (out.area !== undefined) out.area = numeric(out.area);
  if (out.priority !== undefined) out.priority = Number(out.priority) || 0;
  if (out.order !== undefined) out.order = Number(out.order) || 0;
  return out;
}

/**
 * @param {object} body       request body (create: full form; update: the fields being changed)
 * @param {object} [existing] current DB row on update, so partial edits merge instead of overwrite
 */
export function mapRegionWrite(body = {}, existing = null) {
  const isUpdate = Boolean(existing);

  // ---- JSON: content (long-form copy + flat keys + details)
  const storedContent = asObject(existing?.content);
  // mediaDisplay is written only through the validated top-level field
  const { mediaDisplay: _ignored, ...incomingContent } = asObject(body.content);
  let content = deepMerge(storedContent, incomingContent);
  if (body.mediaDisplay !== undefined) {
    const mediaErrors = trekMediaErrors(body.mediaDisplay, ['photos']);
    if (Object.keys(mediaErrors).length) throw fail(mediaErrors);
    content.mediaDisplay = mergeTrekMedia(storedContent.mediaDisplay, body.mediaDisplay);
  }

  // Pull any legacy top-level keys into details so there is only ever one copy of each value.
  const details = { ...asObject(content.details) };
  for (const key of LEGACY_TOP_LEVEL) {
    if (details[key] === undefined && content[key] !== undefined) details[key] = content[key];
  }
  for (const key of LEGACY_TOP_LEVEL) delete content[key];

  for (const key of DETAIL_KEYS) {
    if (body[key] === undefined) continue;
    details[key] =
      isPlainObject(body[key]) && isPlainObject(details[key]) ? deepMerge(details[key], body[key]) : body[key];
  }
  const cleanDetails = coerceNumbers(details);

  for (const key of FLAT_KEYS) {
    if (body[key] !== undefined) content[key] = body[key];
  }
  if (content.bestMonths !== undefined) content.bestMonths = normalizeMonths(content.bestMonths);
  // `stats` is derived (live trek/tour counts) – never persist a client copy.
  delete content.stats;
  content = { ...content, details: cleanDetails };

  // ---- JSON columns: merge partial edits into what is stored
  const meta = body.meta !== undefined ? deepMerge(asObject(existing?.meta), asObject(body.meta)) : undefined;
  const translations =
    body.translations !== undefined
      ? deepMerge(asObject(existing?.translations), asObject(body.translations))
      : undefined;

  // ---- validation on the final, merged values
  const name = body.name ?? existing?.name;
  const slug = body.slug ?? existing?.slug ?? (isUpdate ? undefined : slugFromName(body.name));
  const countryId = body.countryId ?? existing?.countryId;
  // A quick toggle (e.g. hide / feature) must not fail because of unrelated old content,
  // so detail + SEO fields are only validated when the request actually touches them.
  const touchesDetails =
    !isUpdate ||
    body.meta !== undefined ||
    DETAIL_KEYS.some((k) => body[k] !== undefined) ||
    FLAT_KEYS.some((k) => body[k] !== undefined);
  const errors = validateRegion(
    {
      name,
      slug,
      countryId,
      details: touchesDetails ? { ...cleanDetails, altitude: content.altitude } : {},
      meta: touchesDetails ? meta ?? existing?.meta : {},
    },
    { isCreate: !isUpdate }
  );
  if (Object.keys(errors).length) throw fail(errors);

  if (JSON.stringify(content).length > MAX_CONTENT_BYTES) {
    throw new AppError('This region has too much content. Shorten some of the text and try again.', 413);
  }

  const status = normalizeStatus(body.status);

  return pick({
    name: String(name).trim(),
    slug,
    countryId: body.countryId,
    countryName: body.countryName,
    image: body.image !== undefined ? body.image || null : undefined,
    gallery: body.gallery !== undefined ? (Array.isArray(body.gallery) ? body.gallery.filter(Boolean) : []) : undefined,
    content,
    meta,
    translations,
    status: status ?? (isUpdate ? undefined : 'PUBLISHED'),
    visible: body.visible !== undefined ? Boolean(body.visible) : undefined,
    featured: body.featured !== undefined ? Boolean(body.featured) : undefined,
    legacyId: body.legacyId,
  });
}

/* ------------------------------ read ------------------------------ */

/** Flatten content so the admin form, public pages and the home page share one document. */
export function flattenRegion(region) {
  if (!region) return region;
  const content = asObject(region.content);
  const details = asObject(content.details);
  const country = isPlainObject(region.country) ? region.country : null;

  const legacy = {};
  for (const key of LEGACY_TOP_LEVEL) if (content[key] !== undefined) legacy[key] = content[key];

  const counts = isPlainObject(region._count) ? region._count : null;
  const storedStats = asObject(content.stats);
  const stats = counts
    ? { ...storedStats, totalTreks: counts.treks ?? 0, totalTours: counts.tours ?? 0 }
    : storedStats;

  const out = {
    ...region,
    ...legacy,
    ...details,
    ...(isPlainObject(content.mediaDisplay) ? { mediaDisplay: content.mediaDisplay } : {}),
    shortDescription: content.shortDescription || '',
    description: content.description || '',
    accessibility: content.accessibility || 'moderate',
    altitude: asObject(content.altitude),
    climate: content.climate || '',
    bestMonths: normalizeMonths(content.bestMonths),
    coordinates: asObject(details.coordinates ?? legacy.coordinates),
    area: details.area ?? legacy.area ?? '',
    boundaries: details.boundaries ?? legacy.boundaries ?? [],
    topography: asObject(details.topography ?? legacy.topography),
    weather: asObject(details.weather ?? legacy.weather),
    seasons: details.seasons ?? legacy.seasons ?? [],
    videoUrl: details.videoUrl ?? legacy.videoUrl ?? '',
    panoramaUrl: details.panoramaUrl ?? legacy.panoramaUrl ?? '',
    tags: details.tags ?? legacy.tags ?? [],
    stats,
    trekCount: counts?.treks,
    tourCount: counts?.tours,
    countryName: country?.name || region.countryName || '',
    countrySlug: country?.slug || null,
    countryLabel: country?.name || region.countryName || '',
  };
  delete out._count;
  return out;
}

/**
 * Edit-form document. Detail fields are already flattened to the top level, so the nested
 * `content` copy keeps only the long-form page text the Content tab edits.
 */
export function toAdminRegionForm(region) {
  const flat = flattenRegion(region);
  if (!flat) return flat;
  const content = asObject(flat.content);
  const copy = {};
  for (const [key, value] of Object.entries(content)) {
    if (key === 'details' || key === 'stats' || key === 'mediaDisplay' || FLAT_KEYS.includes(key) || LEGACY_TOP_LEVEL.includes(key)) continue;
    copy[key] = value;
  }
  const {
    legacyId: _legacyId,
    createdAt: _createdAt,
    updatedAt: _updatedAt,
    stats: _stats,
    trekCount: _trekCount,
    tourCount: _tourCount,
    countrySlug: _countrySlug,
    countryLabel: _countryLabel,
    ...form
  } = flat;
  return { ...form, content: copy };
}
