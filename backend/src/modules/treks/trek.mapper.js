import { normalizeDifficulty, mergeTrekMedia, trekMediaErrors } from '@tourism/shared';
import { AppError } from '../../lib/errors.js';

/**
 * Trek <-> database mapping.
 *
 * Three clients read and write the same trek rows and must never disagree:
 *   - the admin "Core details" form (flat document, English + French),
 *   - the legacy "Advanced editor" (an older, much larger Mongo-style document),
 *   - the public trek pages.
 *
 * Storage (Prisma `Trek`):
 *   columns            title, slug, subtitle, summary, overview, countryId, regionId, difficulty,
 *                      durationDays, maxAltitudeM, altitudeGainM, priceFrom, pricePrivate, currency,
 *                      bestMonths, groupSizeMin/Max, featuredImage, gallery, travelStyles, status,
 *                      visible, featured, translations …
 *   content (JSON)     highlights, challenges, rewards, faq … (sections the public page reads)
 *   content.extra      every legacy-only section (equipment, health, safety, permits …) so nothing
 *                      the Advanced editor saves is ever lost; flattened back to the top level on read
 *   pricing / meta     JSON buckets
 *
 * `flattenTrek` is the single read path, `mapTrekWrite` the single write path. Both understand the
 * legacy field names (`duration`, `maxAltitude`, `groupSize`, `description` …) as aliases.
 */

export const TREK_STATUSES = ['DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED'];
export const TREK_DIFFICULTIES = ['EASY', 'MODERATE', 'CHALLENGING', 'STRENUOUS', 'EXTREME'];
export const CURRENCIES = ['USD', 'EUR', 'GBP', 'NPR'];
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const MAX_CONTENT_BYTES = 900_000;

/** Legacy-only sections. They live in `content.extra` and come back as top-level keys. */
export const LEGACY_EXTRA_KEYS = [
  'category',
  'type',
  'fitnessLevel',
  'technicalGrade',
  'durationRange',
  'trekDays',
  'totalDistance',
  'averageWalkingHours',
  'restDays',
  'startingAltitude',
  'averageAltitude',
  'acclimatizationDays',
  'ageRestriction',
  'bestSeason',
  'availableMonths',
  'peakSeason',
  'offSeason',
  'weatherConditions',
  'videos',
  'maps',
  'detailedItineraryPdf',
  'documents',
  'startPoint',
  'endPoint',
  'routeType',
  'trailCondition',
  'accommodation',
  'meals',
  'transportation',
  'permits',
  'insurance',
  'equipment',
  'health',
  'safety',
  'guide',
  'cultural',
  'environmental',
  'fitness',
  'booking',
  'externalLinks',
  'tags',
  'popular',
  'trending',
  'order',
  'priority',
  'contentStatus',
];

const MAX_ITINERARY_DAYS = 60;
const MAX_GALLERY = 80;
const MAX_LIST_ITEMS = 200;
const MAX_FAQS = 60;
const MAX_TEXT = 30_000;

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const has = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);
const text = (v, max = MAX_TEXT) => (v === undefined || v === null ? '' : String(v).trim().slice(0, max));
const bool = (v) => v === true || v === 'true' || v === 1;
/** '' / null -> null, a number -> number, anything else -> NaN (validation then rejects it). */
const toNum = (v) => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
};
const strings = (v) =>
  (Array.isArray(v) ? v : [])
    .map((s) => text(s, 2000))
    .filter(Boolean)
    .slice(0, MAX_LIST_ITEMS);
const isUrl = (v) => {
  try {
    const u = new URL(String(v));
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};
const isImageSrc = (v) => isUrl(v) || /^\/[^\s]*$/.test(String(v));
const urlOf = (v) => (isObj(v) ? text(v.url, 2000) : text(v, 2000));

/** The first of `keys` present in `body` (column name first, legacy alias after). */
const pick = (body, ...keys) => keys.find((k) => has(body, k));

/** "active" / "PUBLISHED" / "draft" … -> enum value. Unknown values return null. */
export function normalizeTrekStatus(value) {
  const v = text(value, 40).toUpperCase().replace(/[\s-]+/g, '_');
  if (!v) return null;
  if (TREK_STATUSES.includes(v)) return v;
  if (['ACTIVE', 'PUBLISH', 'LIVE', 'SEASONAL', 'SOLD_OUT'].includes(v)) return 'PUBLISHED';
  if (['INACTIVE', 'COMING_SOON', 'HIDDEN'].includes(v)) return 'DRAFT';
  return null;
}

/* ---------------------------------- validation ---------------------------------- */

/** Validates only what the request touches, so a visibility toggle never fails on old content. */
export function validateTrek(body, existing) {
  const errors = {};
  const isCreate = !existing;

  if (isCreate || has(body, 'title')) {
    if (!text(body.title)) errors.title = 'Enter the trek title';
    else if (text(body.title).length > 200) errors.title = 'Title must be 200 characters or fewer';
  }
  if (isCreate || has(body, 'slug')) {
    const slug = text(body.slug).toLowerCase();
    if (!slug) errors.slug = 'Enter a URL slug';
    else if (!SLUG_RE.test(slug)) errors.slug = 'Use lowercase letters, numbers and single hyphens only';
    else if (slug.length > 200) errors.slug = 'URL slug must be 200 characters or fewer';
  }

  const diffKey = pick(body, 'difficulty');
  if (diffKey && body.difficulty && !normalizeDifficulty(body.difficulty)) errors.difficulty = 'Choose a valid difficulty';

  const statusKey = pick(body, 'status');
  if (statusKey && body.status && !normalizeTrekStatus(body.status)) errors.status = 'Choose Published, Draft, Scheduled or Archived';

  const ranged = [
    ['durationDays', 'duration', 'Duration', 1, 365, true],
    ['maxAltitudeM', 'maxAltitude', 'Maximum altitude', 0, 9000, true],
    ['altitudeGainM', 'altitudeGain', 'Altitude gain', 0, 15000, true],
    ['priceFrom', null, 'Price', 0, 1e9, false],
    ['pricePrivate', null, 'Private price', 0, 1e9, false],
  ];
  for (const [col, alias, label, lo, hi, whole] of ranged) {
    const key = pick(body, col, ...(alias ? [alias] : []));
    if (!key) continue;
    const n = toNum(body[key]);
    if (n === null) continue;
    if (Number.isNaN(n) || n < lo || n > hi || (whole && !Number.isInteger(n))) {
      errors[col] = whole ? `${label} must be a whole number between ${lo} and ${hi}` : `${label} must be between ${lo} and ${hi}`;
    }
  }

  let min = null;
  let max = null;
  if (has(body, 'groupSizeMin') || has(body, 'groupSizeMax')) {
    min = toNum(body.groupSizeMin);
    max = toNum(body.groupSizeMax);
  } else if (isObj(body.groupSize)) {
    min = toNum(body.groupSize.min);
    max = toNum(body.groupSize.max);
  }
  if (Number.isNaN(min) || (min !== null && (min < 1 || min > 500 || !Number.isInteger(min)))) errors.groupSizeMin = 'Group minimum must be a whole number from 1 to 500';
  if (Number.isNaN(max) || (max !== null && (max < 1 || max > 500 || !Number.isInteger(max)))) errors.groupSizeMax = 'Group maximum must be a whole number from 1 to 500';
  if (!errors.groupSizeMax && min !== null && max !== null && min > max) errors.groupSizeMax = 'Group maximum must not be lower than the minimum';

  if (has(body, 'bestMonths')) {
    const months = Array.isArray(body.bestMonths) ? body.bestMonths : [];
    if (months.some((m) => !Number.isInteger(Number(m)) || Number(m) < 1 || Number(m) > 12)) errors.bestMonths = 'Months must be between January and December';
  }

  const currency = body.currency ?? body.pricing?.currency;
  if (currency && !CURRENCIES.includes(String(currency))) errors.currency = 'Choose USD, EUR, GBP or NPR';

  if (has(body, 'featuredImage')) {
    const url = urlOf(body.featuredImage);
    if (url && !isImageSrc(url)) errors.featuredImage = 'Featured image must be an uploaded image or a full link';
  }

  if (isObj(body.meta)) {
    if (text(body.meta.seoTitle).length > 120) errors['meta.seoTitle'] = 'SEO title must be 120 characters or fewer';
    if (text(body.meta.seoDescription).length > 320) errors['meta.seoDescription'] = 'SEO description must be 320 characters or fewer';
    if (text(body.meta.canonicalUrl) && !isUrl(body.meta.canonicalUrl)) errors['meta.canonicalUrl'] = 'Enter a full link starting with http:// or https://';
    const og = urlOf(body.meta.ogImage);
    if (og && !isImageSrc(og)) errors['meta.ogImage'] = 'Enter an uploaded image or a full link';
  }

  // Links from the Advanced editor end up as href / src on the public page: only http(s) (or a site path) is allowed
  const linkProblem = (v) => text(v, 2000) && !isUrl(v) && !/^\/[^\s]*$/.test(text(v, 2000));
  if (isObj(body.externalLinks)) {
    for (const [k, v] of Object.entries(body.externalLinks)) {
      if (linkProblem(v)) errors[`externalLinks.${k}`] = 'Enter a full link starting with http:// or https://';
    }
  }
  if (isObj(body.equipment) && linkProblem(body.equipment.packingList)) errors['equipment.packingList'] = 'Enter a full link starting with http:// or https://';
  for (const key of ['videos', 'maps']) {
    if (has(body, key) && (Array.isArray(body[key]) ? body[key] : []).some((u) => linkProblem(isObj(u) ? u.url : u))) {
      errors[key] = 'Every entry must be a full link starting with http:// or https://';
    }
  }
  if (isObj(body.detailedItineraryPdf) && linkProblem(body.detailedItineraryPdf.url)) errors.detailedItineraryPdf = 'The document link is not valid';

  const profileNumbers = [
    ['totalDistance', 'Total distance', 0, 5000],
    ['averageWalkingHours', 'Average walking hours', 0, 24],
    ['restDays', 'Rest days', 0, 100],
    ['acclimatizationDays', 'Acclimatisation days', 0, 100],
    ['startingAltitude', 'Starting altitude', 0, 9000],
    ['averageAltitude', 'Average altitude', 0, 9000],
  ];
  for (const [key, label, lo, hi] of profileNumbers) {
    if (!has(body, key)) continue;
    const n = toNum(body[key]);
    if (n !== null && (Number.isNaN(n) || n < lo || n > hi)) errors[key] = `${label} must be between ${lo} and ${hi}`;
  }
  if (isObj(body.ageRestriction)) {
    const a = toNum(body.ageRestriction.min);
    const b = toNum(body.ageRestriction.max);
    if (Number.isNaN(a) || (a !== null && (a < 0 || a > 120))) errors['ageRestriction.min'] = 'Minimum age must be between 0 and 120';
    if (Number.isNaN(b) || (b !== null && (b < 0 || b > 120))) errors['ageRestriction.max'] = 'Maximum age must be between 0 and 120';
    if (!errors['ageRestriction.max'] && a !== null && b !== null && a > b) errors['ageRestriction.max'] = 'Maximum age must not be lower than the minimum';
  }

  if (has(body, 'mediaDisplay')) Object.assign(errors, trekMediaErrors(body.mediaDisplay));
  if (Array.isArray(body.gallery) && body.gallery.length > MAX_GALLERY) errors.gallery = `A trek can have at most ${MAX_GALLERY} gallery images`;
  if (Array.isArray(body.itinerary) && body.itinerary.length > MAX_ITINERARY_DAYS) errors.itinerary = `A trek can have at most ${MAX_ITINERARY_DAYS} itinerary days`;
  if (isObj(body.content) && Array.isArray(body.content.faq) && body.content.faq.length > MAX_FAQS) errors['content.faq'] = `A trek can have at most ${MAX_FAQS} questions`;
  return errors;
}

/* ------------------------------------ write ------------------------------------- */

const cleanFaq = (list) =>
  (Array.isArray(list) ? list : [])
    .filter(isObj)
    .map((f) => ({ question: text(f.question, 500), answer: text(f.answer, 5000) }))
    .filter((f) => f.question && f.answer)
    .slice(0, MAX_FAQS);

/** Merge the incoming locale blocks into what is stored: objects merge deeply, everything else replaces. */
function deepMerge(base, incoming) {
  if (!isObj(base) || !isObj(incoming)) return incoming;
  const out = { ...base };
  for (const [k, v] of Object.entries(incoming)) out[k] = isObj(v) && isObj(base[k]) ? deepMerge(base[k], v) : v;
  return out;
}

/**
 * Request body (flat document) -> Prisma data. Only keys present in the body are written, so a
 * partial PATCH ({ visible: false }) leaves everything else untouched.
 */
export function mapTrekWrite(body = {}, existing = null) {
  const errors = validateTrek(body, existing);
  if (Object.keys(errors).length) {
    throw new AppError([...new Set(Object.values(errors))].join('. '), 400, { fields: errors });
  }
  const isCreate = !existing;
  const data = {};

  /* ---- plain columns ---- */
  if (isCreate || has(body, 'title')) data.title = text(body.title, 200);
  if (isCreate || has(body, 'slug')) data.slug = text(body.slug).toLowerCase();
  if (has(body, 'subtitle')) data.subtitle = text(body.subtitle, 300) || null;
  const summaryKey = pick(body, 'summary', 'shortDescription');
  if (summaryKey) data.summary = text(body[summaryKey], 2000) || null;
  const overviewKey = pick(body, 'overview', 'description');
  if (overviewKey) data.overview = text(body[overviewKey]) || null;

  for (const key of ['countryId', 'regionId', 'galleryId', 'featuredImageId']) {
    if (has(body, key)) data[key] = text(body[key], 60) || null;
  }
  if (has(body, 'featuredImage')) data.featuredImage = urlOf(body.featuredImage) || null;
  const stylesKey = pick(body, 'travelStyles');
  if (stylesKey) data.travelStyles = [...new Set(strings(body.travelStyles))];
  const catKey = pick(body, 'categoryIds', 'categories');
  if (catKey) {
    data.categoryIds = [
      ...new Set(
        (Array.isArray(body[catKey]) ? body[catKey] : [])
          .map((c) => (isObj(c) ? text(c.id || c._id || c.slug, 80) : text(c, 80)))
          .filter(Boolean)
      ),
    ];
  }
  if (has(body, 'legacyId')) data.legacyId = body.legacyId ? text(body.legacyId, 80) : null;

  if (has(body, 'gallery')) {
    data.gallery = (Array.isArray(body.gallery) ? body.gallery : []).map(urlOf).filter(Boolean).slice(0, MAX_GALLERY);
  }
  if (has(body, 'itineraryImages')) {
    data.itineraryImages = (Array.isArray(body.itineraryImages) ? body.itineraryImages : []).slice(0, MAX_GALLERY);
  }

  const statusKey = pick(body, 'status');
  if (isCreate || statusKey) data.status = normalizeTrekStatus(body.status) || existing?.status || 'PUBLISHED';
  if (isCreate || has(body, 'visible')) data.visible = has(body, 'visible') ? bool(body.visible) : true;
  if (isCreate || has(body, 'featured')) data.featured = bool(body.featured);
  if (has(body, 'publishedAt')) data.publishedAt = body.publishedAt ? new Date(body.publishedAt) : null;
  if (has(body, 'deletedAt')) data.deletedAt = body.deletedAt ? new Date(body.deletedAt) : null;

  /* ---- numbers (legacy aliases accepted) ---- */
  const numeric = [
    ['durationDays', 'duration'],
    ['maxAltitudeM', 'maxAltitude'],
    ['altitudeGainM', 'altitudeGain'],
    ['priceFrom', null],
    ['pricePrivate', null],
  ];
  for (const [col, alias] of numeric) {
    const key = pick(body, col, ...(alias ? [alias] : []));
    if (key) data[col] = toNum(body[key]);
  }
  // The legacy form keeps the price inside `pricing`
  if (isObj(body.pricing)) {
    if (!has(data, 'priceFrom') && has(body.pricing, 'priceFrom')) data.priceFrom = toNum(body.pricing.priceFrom);
    if (!has(data, 'pricePrivate') && has(body.pricing, 'privatePrice')) data.pricePrivate = toNum(body.pricing.privatePrice);
  }
  const currency = body.currency ?? body.pricing?.currency;
  if (currency && CURRENCIES.includes(String(currency))) data.currency = String(currency);

  if (has(body, 'groupSizeMin') || has(body, 'groupSizeMax')) {
    if (has(body, 'groupSizeMin')) data.groupSizeMin = toNum(body.groupSizeMin);
    if (has(body, 'groupSizeMax')) data.groupSizeMax = toNum(body.groupSizeMax);
  } else if (isObj(body.groupSize)) {
    if (has(body.groupSize, 'min')) data.groupSizeMin = toNum(body.groupSize.min);
    if (has(body.groupSize, 'max')) data.groupSizeMax = toNum(body.groupSize.max);
  }

  if (has(body, 'difficulty')) data.difficulty = body.difficulty ? normalizeDifficulty(body.difficulty) : null;
  if (has(body, 'bestMonths')) {
    data.bestMonths = [...new Set((Array.isArray(body.bestMonths) ? body.bestMonths : []).map(Number))].sort((a, b) => a - b);
  }

  /* ---- content bucket (+ legacy extras) ---- */
  const baseContent = isObj(existing?.content) ? existing.content : {};
  const content = { ...baseContent };
  let contentTouched = false;
  if (isObj(body.content)) {
    // `extra` is managed below, never replaced by a client; a missing key keeps its stored value
    // mediaDisplay is written only through the validated top-level field below
    const { extra: _ignored, mediaDisplay: _ignoredMedia, ...incoming } = body.content;
    for (const [k, v] of Object.entries(incoming)) {
      content[k] = k === 'faq' ? cleanFaq(v) : v;
    }
    contentTouched = true;
  }
  const extra = isObj(baseContent.extra) ? { ...baseContent.extra } : {};
  let extraTouched = false;
  for (const key of LEGACY_EXTRA_KEYS) {
    if (has(body, key)) {
      // A section (equipment, health …) is merged one level deep, so an editor that only shows some of its
      // fields never wipes the others. Lists and plain values are replaced as sent.
      extra[key] = isObj(body[key]) && isObj(extra[key]) ? { ...extra[key], ...body[key] } : body[key];
      extraTouched = true;
    }
  }
  // Group size: min/max are columns, anything else (ideal) is kept as an extra
  if (isObj(body.groupSize) && has(body.groupSize, 'ideal')) {
    extra.groupSize = { ideal: body.groupSize.ideal };
    extraTouched = true;
  }
  if (extraTouched) {
    content.extra = extra;
    contentTouched = true;
  }
  if (has(body, 'mediaDisplay')) {
    content.mediaDisplay = mergeTrekMedia(baseContent.mediaDisplay, body.mediaDisplay);
    contentTouched = true;
  }
  if (has(body, 'highlights')) {
    content.highlights = strings(body.highlights);
    contentTouched = true;
  }
  if (contentTouched || isCreate) {
    if (JSON.stringify(content).length > MAX_CONTENT_BYTES) throw new AppError('This trek has too much content to save.', 413);
    data.content = content;
  }

  /* ---- itinerary (legacy "minimal" itinerary; day rows are edited in the Itinerary tab) ---- */
  if (has(body, 'itinerary')) data.itinerary = (Array.isArray(body.itinerary) ? body.itinerary : []).filter(isObj).slice(0, MAX_ITINERARY_DAYS);

  /* ---- pricing bucket ---- */
  const basePricing = isObj(existing?.pricing) ? existing.pricing : {};
  if (isObj(body.pricing) || has(data, 'priceFrom') || has(data, 'pricePrivate') || has(data, 'currency') || isCreate) {
    const incoming = isObj(body.pricing) ? body.pricing : {};
    const pricing = { ...basePricing, ...incoming };
    if (has(data, 'priceFrom')) pricing.priceFrom = data.priceFrom;
    if (has(data, 'pricePrivate')) pricing.privatePrice = data.pricePrivate;
    if (has(data, 'currency')) pricing.currency = data.currency;
    for (const key of ['priceIncludes', 'priceExcludes']) if (has(incoming, key)) pricing[key] = strings(incoming[key]);
    data.pricing = pricing;
  }

  /* ---- SEO bucket ---- */
  if (isObj(body.meta)) {
    const base = isObj(existing?.meta) ? existing.meta : {};
    const incoming = body.meta;
    const meta = { ...base, ...incoming };
    if (has(incoming, 'seoTitle')) meta.seoTitle = text(incoming.seoTitle, 120);
    if (has(incoming, 'seoDescription')) meta.seoDescription = text(incoming.seoDescription, 320);
    if (has(incoming, 'keywords')) meta.keywords = strings(incoming.keywords);
    if (has(incoming, 'canonicalUrl')) meta.canonicalUrl = text(incoming.canonicalUrl, 500);
    if (has(incoming, 'ogImage')) meta.ogImage = urlOf(incoming.ogImage);
    data.meta = meta;
  }

  /* ---- translations ---- */
  if (has(body, 'translations')) {
    const incoming = isObj(body.translations) ? body.translations : {};
    const base = isObj(existing?.translations) ? existing.translations : {};
    const merged = { ...base };
    for (const [locale, block] of Object.entries(incoming)) merged[locale] = deepMerge(isObj(base[locale]) ? base[locale] : {}, block);
    if (JSON.stringify(merged).length > MAX_CONTENT_BYTES) throw new AppError('The translations are too large to save.', 413);
    data.translations = merged;
  }

  return data;
}

/* ------------------------------------- read ------------------------------------- */

/**
 * Prisma row -> the flat document used by the admin form, the legacy editor and the public pages.
 * Real columns always win over legacy aliases, so there is only one source of truth per value.
 */
export function flattenTrek(trek) {
  if (!trek) return trek;
  const rawContent = isObj(trek.content) ? trek.content : {};
  const { extra: rawExtra, ...content } = rawContent;
  const extra = isObj(rawExtra) ? rawExtra : {};

  const faqRows = Array.isArray(trek.faqs) ? trek.faqs.map((f) => ({ question: f.question, answer: f.answer })) : [];
  // Once content.faq exists it is the source of truth (even when empty); older rows fall back to the Faq table
  const faq = Array.isArray(content.faq) ? content.faq : faqRows;

  // The Itinerary tab (ItineraryDay rows) is the live source; the JSON summary only fills in when there are no day rows
  let itinerary = Array.isArray(trek.itinerary) ? [...trek.itinerary] : [];
  if (Array.isArray(trek.itineraryDays) && trek.itineraryDays.length) {
    // Shaped for the public itinerary component (altitude.end, walkingDistance, accommodation.name)
    itinerary = trek.itineraryDays.map((d) => ({
      day: d.dayNumber,
      title: d.title,
      description: d.description,
      altitude: d.altitude != null ? { end: d.altitude } : undefined,
      walkingDistance: d.distanceKm ?? undefined,
      distanceKm: d.distanceKm,
      accommodation: d.accommodation ? { name: d.accommodation } : undefined,
      meals: d.meals || undefined,
    }));
  }

  const pricing = {
    ...(isObj(trek.pricing) ? trek.pricing : {}),
    ...(trek.priceFrom != null ? { priceFrom: trek.priceFrom } : {}),
    ...(trek.pricePrivate != null ? { privatePrice: trek.pricePrivate } : {}),
    currency: trek.currency || 'USD',
  };
  const meta = isObj(trek.meta) ? trek.meta : {};
  const group = isObj(extra.groupSize) ? extra.groupSize : {};

  return {
    ...extra,
    ...trek,
    _id: trek._id || trek.id,
    content: { ...content, faq },
    ...(isObj(content.mediaDisplay) ? { mediaDisplay: content.mediaDisplay } : {}),
    itinerary,
    pricing,
    meta: { ...meta, ogImage: urlOf(meta.ogImage), keywords: strings(meta.keywords) },
    highlights: strings(content.highlights),
    shortDescription: trek.summary || content.shortDescription || '',
    description: trek.overview || content.description || content.overview || '',
    overview: trek.overview || content.overview || '',
    duration: trek.durationDays ?? null,
    maxAltitude: trek.maxAltitudeM ?? null,
    altitudeGain: trek.altitudeGainM ?? null,
    groupSize: { ...group, min: trek.groupSizeMin ?? null, max: trek.groupSizeMax ?? null },
    categories: Array.isArray(trek.categoryIds) ? trek.categoryIds : [],
  };
}

/** Kept for existing imports. */
export const mapTrekRead = flattenTrek;
