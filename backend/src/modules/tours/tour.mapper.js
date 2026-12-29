import { mergeTrekMedia, trekMediaErrors } from '@tourism/shared';
import { AppError } from '../../lib/errors.js';
import { normalizeStatus } from '../regions/region.mapper.js';

/**
 * Tour <-> database mapping.
 *
 * The admin form and the public tour page both work with one flat document
 * (`title`, `description`, `price.amount`, `duration.days`, `itinerary`, `seo.metaTitle` …).
 * The `Tour` table stores it as a few real columns plus JSON buckets:
 *
 *   columns         title, slug, type, countryId, regionId, trekId, heroImage, gallery, images,
 *                   travelStyles, relatedTourIds, status, visible, featured, translations
 *   pricing (JSON)  priceFrom, currency, pricePer, discount
 *   content (JSON)  shortDescription, longDescription, subtitle, difficulty, durationDays,
 *                   durationNights, highlights, included, itinerary, groupSize, mediaDisplay …
 *   meta (JSON)     seoTitle, seoDescription, keywords, ogImage, canonicalUrl
 *   settings (JSON) order, showInMenu
 *
 * `flattenTour` reverses this for every API read, so the public pages, the admin form and other
 * modules (chatbot ingest reads `content` / `pricing` directly) keep working on the same rows.
 */

export const TOUR_TYPES = [
  'trek',
  'helicopter',
  'honeymoon',
  'lodge',
  'package',
  'tour',
  'cultural',
  'wildlife',
  'safari',
  'expedition',
  'other',
];
export const DIFFICULTIES = ['N/A', 'Easy', 'Moderate', 'Challenging', 'Strenuous', 'Extreme'];
export const CURRENCIES = ['USD', 'EUR', 'GBP', 'NPR'];
export const PRICE_PER = ['person', 'group', 'package'];

export const MAX_CONTENT_BYTES = 600_000;
const MAX_LIST_ITEMS = 200;
const MAX_ITINERARY_DAYS = 60;
const MAX_GALLERY = 60;
const MAX_TEXT = 20_000;

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const text = (v, max = MAX_TEXT) => (v === undefined || v === null ? '' : String(v).trim().slice(0, max));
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
const bool = (v) => v === true || v === 'true' || v === 1;
const isUrl = (v) => {
  try {
    const u = new URL(String(v));
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};
/** Absolute URLs and site-relative upload paths are both valid image sources. */
const isImageSrc = (v) => isUrl(v) || /^\/[^\s]*$/.test(String(v));
const urlOf = (v) => (isObj(v) ? text(v.url, 2000) : text(v, 2000));

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** "MODERATE" / "moderate" -> "Moderate" (seed data uses upper case). */
export function normalizeDifficulty(value) {
  const raw = text(value, 40);
  if (!raw) return 'N/A';
  const found = DIFFICULTIES.find((d) => d.toLowerCase() === raw.toLowerCase());
  return found || raw;
}

/* --------------------------------- sanitizers -------------------------------- */

function cleanItinerary(list) {
  return (Array.isArray(list) ? list : [])
    .filter(isObj)
    .slice(0, MAX_ITINERARY_DAYS)
    .map((d) => ({
      title: text(d.title, 300),
      description: text(d.description),
      activities: strings(d.activities),
      accommodation: text(d.accommodation, 300),
      meals: {
        breakfast: bool(d.meals?.breakfast),
        lunch: bool(d.meals?.lunch),
        dinner: bool(d.meals?.dinner),
      },
    }))
    .filter((d) => d.title || d.description || d.activities.length || d.accommodation)
    // Days are always numbered by position, so removing or reordering a day never leaves gaps.
    .map((d, i) => ({ day: i + 1, ...d }));
}

const range = (v, lo, hi) => ({
  min: Math.max(lo, Math.trunc(toNum(v?.min) ?? lo)),
  max: Math.min(hi, Math.trunc(toNum(v?.max) ?? hi)),
});

const cleanAccommodation = (v) => ({
  type: text(v?.type, 100),
  name: text(v?.name, 200),
  rating: Math.min(5, Math.max(0, toNum(v?.rating) || 0)),
  amenities: strings(v?.amenities),
  description: text(v?.description),
});
const cleanTransportation = (v) => ({ included: bool(v?.included), type: text(v?.type, 200), details: text(v?.details) });
const cleanGuide = (v) => ({ included: bool(v?.included), type: text(v?.type, 200), language: strings(v?.language) });
const cleanMeals = (v) => ({ included: bool(v?.included), type: text(v?.type, 200), dietaryOptions: strings(v?.dietaryOptions) });
const cleanBooking = (v) => ({
  advanceBooking: Math.max(0, Math.trunc(toNum(v?.advanceBooking) || 0)),
  cancellationPolicy: text(v?.cancellationPolicy),
  refundPolicy: text(v?.refundPolicy),
  terms: text(v?.terms),
});

/* ---------------------------------- validation ---------------------------------- */

/** Validates only what the request touches (a visibility toggle must never fail on old content). */
export function validateTour(body, existing) {
  const errors = {};
  const isCreate = !existing;

  if (isCreate || has(body, 'title')) {
    if (!text(body.title)) errors.title = 'Enter the tour title';
    else if (text(body.title).length > 200) errors.title = 'Title must be 200 characters or fewer';
  }
  if (isCreate || has(body, 'slug')) {
    const slug = text(body.slug).toLowerCase();
    if (!slug) errors.slug = 'Enter a URL slug';
    else if (!SLUG_RE.test(slug)) errors.slug = 'Use lowercase letters, numbers and single hyphens only';
  }
  if (has(body, 'type') && body.type !== existing?.type && !TOUR_TYPES.includes(String(body.type))) {
    errors.type = 'Choose a valid tour type';
  }

  const price = isObj(body.price) ? body.price : null;
  if (price) {
    const amount = toNum(price.amount);
    if (Number.isNaN(amount) || (amount !== null && amount < 0)) errors['price.amount'] = 'Price must be zero or more';
    const discount = toNum(price.discount);
    if (Number.isNaN(discount) || (discount !== null && (discount < 0 || discount > 100))) {
      errors['price.discount'] = 'Discount must be between 0 and 100';
    }
    if (price.currency && !CURRENCIES.includes(String(price.currency))) errors['price.currency'] = 'Choose USD, EUR, GBP or NPR';
    if (price.pricePer && !PRICE_PER.includes(String(price.pricePer))) errors['price.pricePer'] = 'Choose person, group or package';
  }

  const duration = isObj(body.duration) ? body.duration : null;
  if (duration) {
    for (const key of ['days', 'nights']) {
      const n = toNum(duration[key]);
      if (Number.isNaN(n) || (n !== null && (n < 0 || n > 365 || !Number.isInteger(n)))) {
        errors[`duration.${key}`] = 'Enter a whole number between 0 and 365';
      }
    }
  }

  for (const [key, label, top] of [
    ['groupSize', 'Group size', 500],
    ['ageRequirement', 'Age', 120],
  ]) {
    const r = isObj(body[key]) ? body[key] : null;
    if (!r) continue;
    const min = toNum(r.min);
    const max = toNum(r.max);
    if (Number.isNaN(min) || (min !== null && (min < 0 || min > top))) errors[`${key}.min`] = `${label} minimum must be between 0 and ${top}`;
    if (Number.isNaN(max) || (max !== null && (max < 0 || max > top))) errors[`${key}.max`] = `${label} maximum must be between 0 and ${top}`;
    if (!errors[`${key}.max`] && min !== null && max !== null && min > max) {
      errors[`${key}.max`] = `${label} maximum must not be lower than the minimum`;
    }
  }

  if (has(body, 'difficulty') && body.difficulty && !DIFFICULTIES.includes(normalizeDifficulty(body.difficulty))) {
    errors.difficulty = 'Choose a valid difficulty';
  }

  if (has(body, 'heroImage')) {
    const url = urlOf(body.heroImage);
    if (url && !isImageSrc(url)) errors.heroImage = 'Hero image must be an uploaded image or a full link';
  }

  if (isObj(body.seo)) {
    if (text(body.seo.metaTitle).length > 120) errors['seo.metaTitle'] = 'SEO title must be 120 characters or fewer';
    if (text(body.seo.metaDescription).length > 320) errors['seo.metaDescription'] = 'SEO description must be 320 characters or fewer';
    if (text(body.seo.canonicalUrl) && !isUrl(body.seo.canonicalUrl)) errors['seo.canonicalUrl'] = 'Enter a full link starting with http:// or https://';
    const og = urlOf(body.seo.ogImage);
    if (og && !isImageSrc(og)) errors['seo.ogImage'] = 'Enter a full link starting with http:// or https://';
  }

  if (Array.isArray(body.itinerary) && body.itinerary.length > MAX_ITINERARY_DAYS) {
    errors.itinerary = `A tour can have at most ${MAX_ITINERARY_DAYS} itinerary days`;
  }
  if (Array.isArray(body.gallery) && body.gallery.length > MAX_GALLERY) {
    errors.gallery = `A tour can have at most ${MAX_GALLERY} gallery images`;
  }
  if (has(body, 'mediaDisplay')) Object.assign(errors, trekMediaErrors(body.mediaDisplay, ['photos']));
  return errors;
}

/* ------------------------------------ write ------------------------------------ */

/**
 * Request body (flat document) -> Prisma data. Only keys present in the body are written, so a
 * partial PATCH ({ visible: false }) leaves everything else untouched.
 */
export function mapTourWrite(body = {}, existing = null) {
  const errors = validateTour(body, existing);
  if (Object.keys(errors).length) {
    throw new AppError([...new Set(Object.values(errors))].join('. '), 400, { fields: errors });
  }
  const isCreate = !existing;
  const data = {};

  /* columns */
  if (isCreate || has(body, 'title')) data.title = text(body.title, 200);
  if (isCreate || has(body, 'slug')) data.slug = text(body.slug).toLowerCase();
  if (has(body, 'type') || isCreate) data.type = text(body.type, 40) || existing?.type || 'tour';
  for (const key of ['countryId', 'regionId', 'trekId', 'galleryId']) {
    if (has(body, key)) data[key] = text(body[key], 60) || null;
  }
  if (has(body, 'travelStyles')) data.travelStyles = [...new Set(strings(body.travelStyles))];
  if (has(body, 'relatedTourIds')) data.relatedTourIds = [...new Set(strings(body.relatedTourIds))];
  if (isCreate || has(body, 'status')) data.status = normalizeStatus(body.status) || existing?.status || 'PUBLISHED';
  if (isCreate || has(body, 'visible')) data.visible = has(body, 'visible') ? bool(body.visible) : true;
  if (isCreate || has(body, 'featured')) data.featured = bool(body.featured);
  if (has(body, 'legacyId')) data.legacyId = body.legacyId || null;

  if (has(body, 'heroImage')) data.heroImage = urlOf(body.heroImage) || null;
  if (has(body, 'gallery') || has(body, 'images')) {
    const source = has(body, 'gallery') ? body.gallery : body.images;
    const urls = (Array.isArray(source) ? source : []).map(urlOf).filter(Boolean).slice(0, MAX_GALLERY);
    data.gallery = urls;
    data.images = urls.map((url) => ({ url, alt: text(body.title ?? existing?.title, 200) }));
  }

  /* content bucket */
  const content = { ...(isObj(existing?.content) ? existing.content : {}) };
  let contentTouched = false;
  const setContent = (key, value) => {
    content[key] = value;
    contentTouched = true;
  };

  if (has(body, 'description')) setContent('shortDescription', text(body.description, 600));
  for (const key of ['longDescription', 'subtitle', 'destination', 'physicalRequirement']) {
    if (has(body, key)) setContent(key, text(body[key], key === 'longDescription' ? MAX_TEXT : 600));
  }
  if (has(body, 'difficulty')) setContent('difficulty', normalizeDifficulty(body.difficulty));
  if (isObj(body.duration)) {
    if (has(body.duration, 'days')) setContent('durationDays', Math.max(0, Math.trunc(toNum(body.duration.days) || 0)));
    if (has(body.duration, 'nights')) setContent('durationNights', Math.max(0, Math.trunc(toNum(body.duration.nights) || 0)));
  }
  for (const key of ['highlights', 'included', 'excluded', 'bestTime', 'equipment']) {
    if (has(body, key)) setContent(key, strings(body[key]));
  }
  if (has(body, 'itinerary')) setContent('itinerary', cleanItinerary(body.itinerary));
  if (isObj(body.groupSize)) setContent('groupSize', range(body.groupSize, 0, 500));
  if (isObj(body.ageRequirement)) setContent('ageRequirement', range(body.ageRequirement, 0, 120));
  if (isObj(body.accommodation)) setContent('accommodation', cleanAccommodation(body.accommodation));
  if (isObj(body.transportation)) setContent('transportation', cleanTransportation(body.transportation));
  if (isObj(body.guide)) setContent('guide', cleanGuide(body.guide));
  if (isObj(body.meals)) setContent('meals', cleanMeals(body.meals));
  if (isObj(body.booking)) setContent('booking', cleanBooking(body.booking));
  if (has(body, 'mediaDisplay')) setContent('mediaDisplay', mergeTrekMedia(content.mediaDisplay, body.mediaDisplay));
  if (contentTouched || isCreate) {
    if (JSON.stringify(content).length > MAX_CONTENT_BYTES) throw new AppError('This tour has too much content to save.', 413);
    data.content = content;
  }

  /* pricing bucket */
  if (isObj(body.price) || isCreate) {
    const price = isObj(body.price) ? body.price : {};
    const base = isObj(existing?.pricing) ? existing.pricing : {};
    data.pricing = {
      ...base,
      currency: CURRENCIES.includes(price.currency) ? price.currency : base.currency || 'USD',
      priceFrom: has(price, 'amount') ? Math.max(0, toNum(price.amount) || 0) : base.priceFrom ?? 0,
      pricePer: PRICE_PER.includes(price.pricePer) ? price.pricePer : base.pricePer || 'person',
      discount: has(price, 'discount') ? Math.min(100, Math.max(0, toNum(price.discount) || 0)) : base.discount ?? 0,
    };
  }

  /* meta (SEO) bucket */
  if (isObj(body.seo)) {
    const base = isObj(existing?.meta) ? existing.meta : {};
    data.meta = {
      ...base,
      seoTitle: text(body.seo.metaTitle, 120),
      seoDescription: text(body.seo.metaDescription, 320),
      keywords: strings(body.seo.keywords),
      ogImage: urlOf(body.seo.ogImage),
      canonicalUrl: text(body.seo.canonicalUrl, 500),
    };
  }

  /* settings bucket (only display options; visible/featured/status are real columns) */
  if (isObj(body.settings) && (has(body.settings, 'order') || has(body.settings, 'showInMenu'))) {
    const base = isObj(existing?.settings) ? existing.settings : {};
    data.settings = {
      ...base,
      order: Math.trunc(toNum(body.settings.order) || 0),
      showInMenu: bool(body.settings.showInMenu),
    };
  } else if (isCreate) {
    data.settings = {};
  }

  if (has(body, 'translations')) {
    const incoming = isObj(body.translations) ? body.translations : {};
    const merged = { ...(isObj(existing?.translations) ? existing.translations : {}), ...incoming };
    if (JSON.stringify(merged).length > MAX_CONTENT_BYTES) throw new AppError('The translations are too large to save.', 413);
    data.translations = merged;
  }

  return data;
}

/* ------------------------------------ read ------------------------------------- */

const TO_STATUS = { PUBLISHED: 'active', DRAFT: 'draft', ARCHIVED: 'archived', SCHEDULED: 'draft' };

/** Prisma row -> the flat document the admin form and public pages use. Raw buckets stay available. */
export function flattenTour(row) {
  if (!row) return row;
  const content = isObj(row.content) ? row.content : {};
  const pricing = isObj(row.pricing) ? row.pricing : {};
  const meta = isObj(row.meta) ? row.meta : {};
  const settings = isObj(row.settings) ? row.settings : {};

  const galleryUrls = (Array.isArray(row.gallery) ? row.gallery : []).map(urlOf).filter(Boolean);
  const imageList = (Array.isArray(row.images) ? row.images : [])
    .map((i) => (isObj(i) ? { ...i, url: text(i.url, 2000) } : { url: text(i, 2000) }))
    .filter((i) => i.url);
  const images = imageList.length ? imageList : galleryUrls.map((url) => ({ url, alt: row.title }));

  const days = Number(content.durationDays) || 0;
  const group = isObj(content.groupSize) ? content.groupSize : {};
  const age = isObj(content.ageRequirement) ? content.ageRequirement : {};

  return {
    ...row,
    description: content.shortDescription ?? content.description ?? '',
    longDescription: content.longDescription ?? '',
    subtitle: content.subtitle ?? '',
    destination: content.destination ?? row.country?.name ?? '',
    physicalRequirement: content.physicalRequirement ?? '',
    difficulty: normalizeDifficulty(content.difficulty),
    price: {
      amount: Number(pricing.priceFrom ?? pricing.amount) || 0,
      currency: pricing.currency || 'USD',
      pricePer: pricing.pricePer || 'person',
      discount: Number(pricing.discount) || 0,
    },
    duration: { days, nights: Number(content.durationNights) || 0 },
    groupSize: { min: Number(group.min) || 1, max: Number(group.max) || 12 },
    ageRequirement: { min: Number(age.min) || 0, max: Number(age.max) || 100 },
    highlights: strings(content.highlights),
    included: strings(content.included),
    excluded: strings(content.excluded),
    bestTime: strings(content.bestTime),
    equipment: strings(content.equipment),
    itinerary: cleanItinerary(content.itinerary),
    accommodation: cleanAccommodation(content.accommodation),
    transportation: cleanTransportation(content.transportation),
    guide: cleanGuide(content.guide),
    meals: cleanMeals(content.meals),
    booking: cleanBooking(content.booking),
    heroImage: { url: row.heroImage || '', alt: row.title },
    images,
    gallery: galleryUrls.length ? galleryUrls : images.map((i) => i.url),
    ...(isObj(content.mediaDisplay) ? { mediaDisplay: content.mediaDisplay } : {}),
    seo: {
      metaTitle: meta.seoTitle || '',
      metaDescription: meta.seoDescription || '',
      keywords: strings(meta.keywords),
      ogImage: { url: urlOf(meta.ogImage) },
      canonicalUrl: meta.canonicalUrl || '',
    },
    settings: {
      ...settings,
      order: Number(settings.order) || 0,
      showInMenu: Boolean(settings.showInMenu),
      // Legacy readers (public pages, sitemap) look here
      visible: row.visible,
      featured: row.featured,
      status: TO_STATUS[row.status] || 'active',
    },
    countryName: row.country?.name || '',
    countrySlug: row.country?.slug || '',
    regionName: row.region?.name || '',
    regionSlug: row.region?.slug || '',
  };
}
