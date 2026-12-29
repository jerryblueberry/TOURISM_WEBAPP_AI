import { z } from 'zod';
import { mergeTrekMedia, trekMediaErrors } from '@tourism/shared';
import { AppError } from '../../lib/errors.js';

/**
 * Country <-> database mapping.
 *
 * The admin form edits a rich document (geography, culture, safety, trekking, SEO…), but the
 * `Country` table only has a few real columns. Everything else lives in JSON:
 *
 *   columns            name, slug, code, image, gallery, status, visible, featured, meta, stats, translations
 *   content (JSON)     flat marketing fields the public site reads (flag, description, currency, …)
 *                      + the long-form `content.*` copy (overview, history, attractions, faqs, …)
 *                      + `content.mediaDisplay` = how the gallery photos look on the public page
 *                      + `content.details` = every other form field (see DETAIL_KEYS)
 *
 * `flattenCountry` reverses this so the admin form and public pages see one flat document.
 */

/** Flat keys the public site already reads straight from `content`. */
const CONTENT_KEYS = [
  'flag',
  'shortDescription',
  'description',
  'currency',
  'language',
  'timezone',
  'highlights',
  'bestMonths',
  'climate',
];

/** Admin-form fields without their own column: stored under `content.details`. */
export const DETAIL_KEYS = [
  'videoUrl',
  'brochureUrl',
  'coordinates',
  'area',
  'population',
  'capital',
  'continent',
  'borders',
  'topography',
  'currencySymbol',
  'officialLanguages',
  'callingCode',
  'internetTLD',
  'drivingSide',
  'visaRequired',
  'visaTypes',
  'vaccinations',
  'travelWarnings',
  'seasons',
  'religion',
  'ethnicGroups',
  'culture',
  'safety',
  'trekking',
  'externalLinks',
  'customFields',
  'tags',
  'priority',
  'order',
  'contentStatus',
];

/* ------------------------------ validation ------------------------------ */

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
      field: 'status',
    });
  }
  return mapped;
}

const slugSchema = z
  .string()
  .trim()
  .min(1, 'URL slug is required')
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'URL slug can only use lowercase letters, numbers and single hyphens');

const writeSchema = z.object({
  name: z.string().trim().min(1, 'Country name is required').max(120),
  slug: slugSchema,
  code: z
    .union([z.string(), z.null()])
    .optional()
    .transform((v) => (v == null ? '' : String(v).trim().toUpperCase()))
    .refine((v) => v === '' || /^[A-Z]{2,3}$/.test(v), 'Country code must be 2 or 3 letters (e.g. NP or NPL)'),
});

function fail(err) {
  const issues = err.issues || [];
  const message = issues.map((i) => i.message).join('. ') || 'Invalid country data';
  return new AppError(message, 400, {
    fields: Object.fromEntries(issues.map((i) => [i.path.join('.') || 'body', i.message])),
  });
}

/* ------------------------------ helpers ------------------------------ */

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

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

const asObject = (v) => (isPlainObject(v) ? v : {});
const pick = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));

/* ------------------------------ write ------------------------------ */

/**
 * @param {object} body     request body (create: full form; update: only the changed fields)
 * @param {object} [existing] current DB row on update, so partial edits merge instead of overwrite
 */
export function mapCountryWrite(body = {}, existing = null) {
  const isUpdate = Boolean(existing);

  // ---- columns that need validation (required on create, optional on update)
  const slugFromName = (name) =>
    String(name || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

  const candidate = {
    name: body.name ?? existing?.name,
    slug: body.slug ?? existing?.slug ?? slugFromName(body.name),
    code: body.code !== undefined ? body.code : existing?.code,
  };
  const parsed = writeSchema.safeParse(candidate);
  if (!parsed.success) throw fail(parsed.error);

  // ---- JSON: content (legacy flat keys + long-form copy + details)
  const baseContent = asObject(existing?.content);
  // mediaDisplay is written only through the validated top-level field
  const { mediaDisplay: _ignored, ...incomingContent } = asObject(body.content);
  let content = deepMerge(baseContent, incomingContent);
  if (body.mediaDisplay !== undefined) {
    const fields = trekMediaErrors(body.mediaDisplay, ['photos']);
    if (Object.keys(fields).length) throw new AppError(Object.values(fields).join('. '), 400, { fields });
    content.mediaDisplay = mergeTrekMedia(baseContent.mediaDisplay, body.mediaDisplay);
  }

  for (const key of CONTENT_KEYS) {
    if (body[key] !== undefined) content[key] = body[key];
  }

  const details = { ...asObject(content.details) };
  for (const key of DETAIL_KEYS) {
    if (body[key] === undefined) continue;
    details[key] = isPlainObject(body[key]) && isPlainObject(details[key])
      ? deepMerge(details[key], body[key])
      : body[key];
  }
  if (Object.keys(details).length) content = { ...content, details };

  // ---- JSON columns: merge partial edits into what is stored
  const meta = body.meta !== undefined ? deepMerge(asObject(existing?.meta), asObject(body.meta)) : undefined;
  const stats = body.stats !== undefined ? deepMerge(asObject(existing?.stats), asObject(body.stats)) : undefined;
  const translations =
    body.translations !== undefined
      ? deepMerge(asObject(existing?.translations), asObject(body.translations))
      : undefined;

  const status = normalizeStatus(body.status);

  return pick({
    name: parsed.data.name,
    slug: parsed.data.slug,
    code: parsed.data.code || null,
    image: body.image !== undefined ? body.image || null : undefined,
    gallery: body.gallery !== undefined ? (Array.isArray(body.gallery) ? body.gallery : []) : undefined,
    content,
    meta,
    stats,
    translations,
    status: status ?? (isUpdate ? undefined : 'PUBLISHED'),
    visible: body.visible,
    featured: body.featured,
    legacyId: body.legacyId,
  });
}

/* ------------------------------ read ------------------------------ */

export function flattenCountry(country) {
  if (!country) return country;
  const content = asObject(country.content);
  const details = asObject(content.details);
  const stats = asObject(country.stats);

  return {
    ...country,
    // every admin-form field stored under content.details
    ...details,
    _id: country._id || country.id,
    ...(isPlainObject(content.mediaDisplay) ? { mediaDisplay: content.mediaDisplay } : {}),
    flag: content.flag || country.flag || '',
    shortDescription: content.shortDescription || country.shortDescription || '',
    description: content.description || country.description || '',
    currency: content.currency || country.currency || '',
    language: content.language || country.language || '',
    highlights: content.highlights || country.highlights || [],
    bestMonths: content.bestMonths || country.bestMonths || [],
    climate: content.climate || country.climate || '',
    totalRegions: stats.regions ?? country.totalRegions ?? 0,
    totalTreks: stats.treks ?? country.totalTreks ?? 0,
    totalTours: stats.tours ?? country.totalTours ?? 0,
  };
}
