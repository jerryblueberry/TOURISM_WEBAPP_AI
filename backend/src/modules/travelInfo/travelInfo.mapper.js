import { mergeTrekMedia, trekMediaErrors } from '@tourism/shared';
import { AppError } from '../../lib/errors.js';
import { normalizeStatus } from '../regions/region.mapper.js';

/**
 * TravelInfo <-> database mapping.
 *
 * The admin form and the public pages use one flat document (`title`, `shortDescription`,
 * `sections`, `practicalInfo.importantNotes`, `faqs`, `seo.metaTitle` …). The table stores it as:
 *
 *   columns          title, slug, category, countryIds, featured, showInMenu, sortOrder,
 *                    status, visible, translations
 *   content (JSON)   shortDescription, description, faqs, links, mediaDisplay (how the gallery photos look)
 *   sections (JSON)  [{ title, content, bullets }]
 *   practicalInfo    importantNotes, requirements, documents, costs
 *   media (JSON)     heroImage
 *   meta (JSON)      seoTitle, seoDescription, keywords, ogImage, canonicalUrl
 *
 * Writes only touch the keys present in the request (a `{ visible: false }` PATCH leaves the rest
 * alone) and validation only covers the touched keys. `flattenTravelInfo` reverses the mapping for
 * every API read and also understands the older seed shape (`section.body`, `meta.description`).
 */

export const TRAVEL_CATEGORIES = [
  'visa',
  'permits',
  'health',
  'safety',
  'weather',
  'packing',
  'currency',
  'communication',
  'transportation',
  'accommodation',
  'food',
  'culture',
  'etiquette',
  'emergency',
  'insurance',
  'equipment',
  'guides',
  'general',
];

export const MAX_BYTES = 400_000;
const MAX_SECTIONS = 40;
const MAX_FAQS = 60;
const MAX_LINKS = 30;
const MAX_COSTS = 60;
const MAX_LIST_ITEMS = 100;
const MAX_TEXT = 20_000;
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const text = (v, max = MAX_TEXT) => (v === undefined || v === null ? '' : String(v).trim().slice(0, max));
const strings = (v, max = 1000) =>
  (Array.isArray(v) ? v : [])
    .map((s) => text(s, max))
    .filter(Boolean)
    .slice(0, MAX_LIST_ITEMS);
const bool = (v) => v === true || v === 'true' || v === 1;
const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
};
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

/* --------------------------------- sanitizers -------------------------------- */

const cleanSections = (list) =>
  (Array.isArray(list) ? list : [])
    .filter(isObj)
    .slice(0, MAX_SECTIONS)
    .map((s) => ({
      title: text(s.title, 300),
      // `body` is what the first seed used; both are read, `content` is written.
      content: text(s.content ?? s.body),
      bullets: strings(s.bullets),
    }))
    .filter((s) => s.title || s.content || s.bullets.length);

const cleanFaqs = (list) =>
  (Array.isArray(list) ? list : [])
    .filter(isObj)
    .slice(0, MAX_FAQS)
    .map((f) => ({ question: text(f.question, 500), answer: text(f.answer) }))
    .filter((f) => f.question || f.answer);

const cleanLinks = (list) =>
  (Array.isArray(list) ? list : [])
    .filter(isObj)
    .slice(0, MAX_LINKS)
    .map((l) => ({ label: text(l.label, 200), url: text(l.url, 1000) }))
    .filter((l) => l.label || l.url);

const cleanCosts = (list) =>
  (Array.isArray(list) ? list : [])
    .filter(isObj)
    .slice(0, MAX_COSTS)
    .map((c) => ({ label: text(c.label, 200), amount: text(c.amount, 100), note: text(c.note, 500) }))
    .filter((c) => c.label || c.amount || c.note);

/* ---------------------------------- validation ---------------------------------- */

/** Validates only what the request touches. Returns `{ path: message }`. */
export function validateTravelInfo(body, existing) {
  const errors = {};
  const isCreate = !existing;

  if (isCreate || has(body, 'title')) {
    if (!text(body.title)) errors.title = 'Enter the guide title';
    else if (text(body.title).length > 200) errors.title = 'Title must be 200 characters or fewer';
  }
  if (isCreate || has(body, 'slug')) {
    const slug = text(body.slug).toLowerCase();
    if (!slug) errors.slug = 'Enter a URL slug';
    else if (!SLUG_RE.test(slug)) errors.slug = 'Use lowercase letters, numbers and single hyphens only';
  }
  if (isCreate || (has(body, 'category') && body.category !== existing?.category)) {
    if (!TRAVEL_CATEGORIES.includes(String(body.category || ''))) errors.category = 'Choose a category';
  }
  if (has(body, 'shortDescription') && text(body.shortDescription).length > 400) {
    errors.shortDescription = 'Summary must be 400 characters or fewer';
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
  if (Array.isArray(body.sections) && body.sections.length > MAX_SECTIONS) errors.sections = `A guide can have at most ${MAX_SECTIONS} sections`;
  if (Array.isArray(body.faqs) && body.faqs.length > MAX_FAQS) errors.faqs = `A guide can have at most ${MAX_FAQS} questions`;
  if (Array.isArray(body.links)) {
    const badLink = body.links.findIndex((l) => isObj(l) && text(l.url) && !isUrl(l.url));
    if (badLink >= 0) errors[`links.${badLink}.url`] = 'Enter a full link starting with http:// or https://';
  }
  if (has(body, 'menuOrder')) {
    const n = Number(body.menuOrder);
    if (!Number.isFinite(n) || n < 0 || n > 100000) errors.menuOrder = 'Order must be a number from 0 to 100000';
  }
  if (has(body, 'mediaDisplay')) Object.assign(errors, trekMediaErrors(body.mediaDisplay, ['photos']));
  return errors;
}

/* ------------------------------------ write ------------------------------------ */

/** Request body (flat document) -> Prisma data. */
export function mapTravelInfoWrite(body = {}, existing = null) {
  const errors = validateTravelInfo(body, existing);
  if (Object.keys(errors).length) {
    throw new AppError([...new Set(Object.values(errors))].join('. '), 400, { fields: errors });
  }
  const isCreate = !existing;
  const data = {};

  if (isCreate || has(body, 'title')) data.title = text(body.title, 200);
  if (isCreate || has(body, 'slug')) data.slug = text(body.slug).toLowerCase();
  if (isCreate || has(body, 'category')) data.category = text(body.category, 40) || existing?.category || 'general';
  if (has(body, 'countryIds')) data.countryIds = [...new Set(strings(body.countryIds, 60))];
  if (isCreate || has(body, 'status')) data.status = normalizeStatus(body.status) || existing?.status || 'PUBLISHED';
  if (isCreate || has(body, 'visible')) data.visible = has(body, 'visible') ? bool(body.visible) : true;
  if (isCreate || has(body, 'featured')) data.featured = bool(body.featured);
  if (isCreate || has(body, 'showInMenu')) data.showInMenu = has(body, 'showInMenu') ? bool(body.showInMenu) : true;
  if (has(body, 'menuOrder')) data.sortOrder = Math.max(0, toInt(body.menuOrder));
  if (has(body, 'legacyId')) data.legacyId = body.legacyId || null;

  /* content bucket */
  const content = { ...(isObj(existing?.content) ? existing.content : {}) };
  let contentTouched = false;
  const setContent = (key, value) => {
    content[key] = value;
    contentTouched = true;
  };
  if (has(body, 'shortDescription')) setContent('shortDescription', text(body.shortDescription, 400));
  if (has(body, 'description')) setContent('description', text(body.description));
  if (has(body, 'faqs')) setContent('faqs', cleanFaqs(body.faqs));
  if (has(body, 'links')) setContent('links', cleanLinks(body.links));
  if (has(body, 'mediaDisplay')) setContent('mediaDisplay', mergeTrekMedia(content.mediaDisplay, body.mediaDisplay));
  if (contentTouched || isCreate) {
    if (JSON.stringify(content).length > MAX_BYTES) throw new AppError('This guide has too much content to save.', 413);
    data.content = content;
  }

  if (has(body, 'sections')) data.sections = cleanSections(body.sections);

  if (isObj(body.practicalInfo)) {
    const base = isObj(existing?.practicalInfo) ? existing.practicalInfo : {};
    const next = { ...base };
    const p = body.practicalInfo;
    if (has(p, 'importantNotes')) next.importantNotes = strings(p.importantNotes);
    if (has(p, 'requirements')) next.requirements = strings(p.requirements);
    if (has(p, 'documents')) next.documents = strings(p.documents);
    if (has(p, 'costs')) next.costs = cleanCosts(p.costs);
    data.practicalInfo = next;
  }

  if (has(body, 'heroImage')) {
    const base = isObj(existing?.media) ? existing.media : {};
    data.media = { ...base, heroImage: urlOf(body.heroImage) };
  }

  if (isObj(body.seo)) {
    const base = isObj(existing?.meta) ? existing.meta : {};
    data.meta = {
      ...base,
      seoTitle: text(body.seo.metaTitle, 120),
      seoDescription: text(body.seo.metaDescription, 320),
      keywords: strings(body.seo.keywords, 100),
      ogImage: urlOf(body.seo.ogImage),
      canonicalUrl: text(body.seo.canonicalUrl, 500),
    };
  }

  if (has(body, 'translations')) {
    const incoming = isObj(body.translations) ? body.translations : {};
    const merged = { ...(isObj(existing?.translations) ? existing.translations : {}), ...incoming };
    if (JSON.stringify(merged).length > MAX_BYTES) throw new AppError('The translations are too large to save.', 413);
    data.translations = merged;
  }

  return data;
}

/* ------------------------------------ read ------------------------------------- */

const TO_STATUS = { PUBLISHED: 'published', DRAFT: 'draft', ARCHIVED: 'archived', SCHEDULED: 'draft' };

/** Prisma row -> flat document for the admin form and the public pages. Raw buckets stay available. */
export function flattenTravelInfo(row) {
  if (!row) return row;
  const content = isObj(row.content) ? row.content : {};
  const practical = isObj(row.practicalInfo) ? row.practicalInfo : {};
  const media = isObj(row.media) ? row.media : {};
  const meta = isObj(row.meta) ? row.meta : {};
  const countryIds = Array.isArray(row.countryIds) ? row.countryIds : [];

  const shortDescription = content.shortDescription ?? meta.description ?? '';
  return {
    ...row,
    shortDescription,
    description: content.description ?? '',
    heroImage: { url: urlOf(media.heroImage), alt: row.title },
    sections: cleanSections(row.sections),
    practicalInfo: {
      importantNotes: strings(practical.importantNotes),
      requirements: strings(practical.requirements),
      documents: strings(practical.documents),
      costs: cleanCosts(practical.costs),
      applicableCountries: countryIds,
    },
    faqs: cleanFaqs(content.faqs),
    links: cleanLinks(content.links),
    ...(isObj(content.mediaDisplay) ? { mediaDisplay: content.mediaDisplay } : {}),
    seo: {
      metaTitle: meta.seoTitle || '',
      metaDescription: meta.seoDescription || meta.description || '',
      keywords: strings(meta.keywords, 100),
      ogImage: { url: urlOf(meta.ogImage) },
      canonicalUrl: meta.canonicalUrl || '',
    },
    menuOrder: row.sortOrder ?? 0,
    // Legacy readers (menu helper) look at these
    priority: row.featured ? 'high' : 'medium',
    legacyStatus: TO_STATUS[row.status] || 'published',
  };
}

const cardText = (value) => (typeof value === 'string' && value.trim() ? value : undefined);

/**
 * Public guide cards: title, short intro, topic and cover. Sections, FAQs and practical notes
 * stay on the guide page. French card text is kept so the list can switch language in place.
 */
export function toTravelInfoCard(item) {
  if (!item) return item;
  const fr = isObj(item.translations?.fr) ? item.translations.fr : null;
  const card = {
    id: item.id,
    _id: item.id,
    slug: item.slug,
    title: item.title,
    shortDescription: item.shortDescription || '',
    category: item.category || 'general',
    featured: Boolean(item.featured),
    heroImage: {
      url: item.heroImage?.url || '',
      alt: item.heroImage?.alt || item.title || '',
    },
  };
  if (fr) {
    const translated = {};
    for (const key of ['title', 'shortDescription']) {
      const value = cardText(fr[key]);
      if (value) translated[key] = value;
    }
    if (Object.keys(translated).length) card.translations = { fr: translated };
  }
  return card;
}

/** Columns a public card needs. Older guides keep the intro in `meta.description`. */
export const TRAVEL_INFO_CARD_SELECT = {
  id: true,
  slug: true,
  title: true,
  category: true,
  featured: true,
  sortOrder: true,
  content: true,
  media: true,
  meta: true,
  translations: true,
};
