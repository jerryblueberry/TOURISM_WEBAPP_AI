import { AppError } from '../../lib/errors.js';
import { normalizeStatus } from '../regions/region.mapper.js';
import { BLOG_CATEGORIES, blogSlug, effectiveSeo, mergeTrekMedia, postWordCount, readingMinutes, trekMediaErrors } from '@tourism/shared';

/**
 * Blog <-> database mapping.
 *
 * The admin form and the public pages use one flat document (`title`, `excerpt`, `sections`, `faqs`,
 * `seo.metaTitle` …). The table stores it as:
 *
 *   columns          title, slug, category, tags, excerpt, authorName, readingMinutes, featured, publishedAt,
 *                    featuredImage, related*Ids, status, visible, translations
 *   content (JSON)   sections[{ heading, body, bullets, image, imageAlt }], faqs[{ question, answer }], featuredImageAlt,
 *                    mediaDisplay (how the gallery photos look)
 *   meta (JSON)      seoTitle, seoDescription, keywords, ogImage, canonicalUrl, noindex   (only what the editor typed)
 *
 * Writes only touch the keys present in the request (a `{ visible: false }` PATCH leaves the rest alone) and
 * validation only covers the touched keys. `readingMinutes` is always derived from the article text.
 * `flattenBlog` reverses the mapping for every read and adds `seoEffective`: the editor's SEO values with
 * automatic fallbacks, which is what the website uses.
 */

export const BLOG_CATEGORY_VALUES = BLOG_CATEGORIES.map((c) => c.value);
export const MAX_BYTES = 500_000;
const MAX_SECTIONS = 60;
const MAX_FAQS = 30;
const MAX_BULLETS = 30;
const MAX_TAGS = 12;
const MAX_RELATED = 12;
const MAX_TEXT = 20_000;
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const text = (v, max = MAX_TEXT) => (v === undefined || v === null ? '' : String(v).trim().slice(0, max));
const strings = (v, max = 300, limit = 100) =>
  (Array.isArray(v) ? v : [])
    .map((s) => text(s, max))
    .filter(Boolean)
    .slice(0, limit);
const bool = (v) => v === true || v === 'true' || v === 1;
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
const parseDate = (v) => {
  if (v === null || v === '' || v === undefined) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

/* --------------------------------- sanitizers -------------------------------- */

export const cleanSections = (list) =>
  (Array.isArray(list) ? list : [])
    .filter(isObj)
    .slice(0, MAX_SECTIONS)
    .map((s) => ({
      heading: text(s.heading ?? s.title, 200),
      body: text(s.body ?? s.content),
      bullets: strings(s.bullets, 1000, MAX_BULLETS),
      image: urlOf(s.image),
      imageAlt: text(s.imageAlt, 200),
    }))
    .filter((s) => s.heading || s.body || s.bullets.length || s.image);

export const cleanFaqs = (list) =>
  (Array.isArray(list) ? list : [])
    .filter(isObj)
    .slice(0, MAX_FAQS)
    .map((f) => ({ question: text(f.question, 500), answer: text(f.answer, 4000) }))
    .filter((f) => f.question || f.answer);

const cleanTags = (v) => [...new Set(strings(v, 40, MAX_TAGS).map((t) => t.toLowerCase()))];

/* ---------------------------------- validation ---------------------------------- */

/** Validates only what the request touches. Returns `{ path: message }`. */
export function validateBlog(body, existing, now = new Date()) {
  const errors = {};
  const isCreate = !existing;

  if (isCreate || has(body, 'title')) {
    if (!text(body.title)) errors.title = 'Enter the post title';
    else if (text(body.title).length > 200) errors.title = 'Title must be 200 characters or fewer';
  }
  if (isCreate || has(body, 'slug')) {
    const slug = text(body.slug).toLowerCase();
    if (!slug) errors.slug = 'Enter a URL slug';
    else if (!SLUG_RE.test(slug)) errors.slug = 'Use lowercase letters, numbers and single hyphens only';
    else if (slug.length > 120) errors.slug = 'URL slug must be 120 characters or fewer';
  }
  if (isCreate || (has(body, 'category') && body.category !== existing?.category)) {
    if (!BLOG_CATEGORY_VALUES.includes(String(body.category || ''))) errors.category = 'Choose a category';
  }
  if (has(body, 'excerpt') && text(body.excerpt).length > 400) errors.excerpt = 'Summary must be 400 characters or fewer';
  if (has(body, 'authorName') && text(body.authorName).length > 100) errors.authorName = 'Author name must be 100 characters or fewer';
  if (has(body, 'tags') && Array.isArray(body.tags) && body.tags.filter((t) => text(t)).length > MAX_TAGS) errors.tags = `Use at most ${MAX_TAGS} tags`;

  if (has(body, 'featuredImage')) {
    const url = urlOf(body.featuredImage);
    if (url && !isImageSrc(url)) errors.featuredImage = 'Cover image must be an uploaded image or a full link';
  }
  if (has(body, 'featuredImageAlt') && text(body.featuredImageAlt).length > 200) errors.featuredImageAlt = 'Image description must be 200 characters or fewer';

  if (Array.isArray(body.sections)) {
    if (body.sections.length > MAX_SECTIONS) errors.sections = `A post can have at most ${MAX_SECTIONS} sections`;
    body.sections.forEach((s, i) => {
      if (isObj(s) && text(s.image) && !isImageSrc(urlOf(s.image))) errors[`sections.${i}.image`] = 'Use an uploaded image or a full link';
    });
  }
  if (Array.isArray(body.faqs) && body.faqs.length > MAX_FAQS) errors.faqs = `A post can have at most ${MAX_FAQS} questions`;

  if (has(body, 'mediaDisplay')) Object.assign(errors, trekMediaErrors(body.mediaDisplay, ['photos']));

  for (const key of ['relatedTrekIds', 'relatedRegionIds', 'relatedCountryIds']) {
    if (has(body, key) && Array.isArray(body[key]) && body[key].length > MAX_RELATED) errors[key] = `Choose at most ${MAX_RELATED}`;
  }

  if (isObj(body.seo)) {
    if (text(body.seo.metaTitle).length > 120) errors['seo.metaTitle'] = 'SEO title must be 120 characters or fewer';
    if (text(body.seo.metaDescription).length > 320) errors['seo.metaDescription'] = 'SEO description must be 320 characters or fewer';
    if (text(body.seo.canonicalUrl) && !isUrl(body.seo.canonicalUrl)) errors['seo.canonicalUrl'] = 'Enter a full link starting with http:// or https://';
    const og = urlOf(body.seo.ogImage);
    if (og && !isImageSrc(og)) errors['seo.ogImage'] = 'Enter a full link or upload an image';
  }

  if (has(body, 'publishedAt') && parseDate(body.publishedAt) === undefined) errors.publishedAt = 'Enter a valid date and time';

  // Resulting state rules (status + date + content)
  const status = has(body, 'status') ? normalizeStatus(body.status) : existing?.status;
  if (status === 'SCHEDULED') {
    const when = has(body, 'publishedAt') ? parseDate(body.publishedAt) : existing?.publishedAt ? new Date(existing.publishedAt) : null;
    if (!when) errors.publishedAt = 'Choose the date and time this post should go live';
    else if (when.getTime() <= now.getTime() && (has(body, 'publishedAt') || has(body, 'status'))) errors.publishedAt = 'Choose a date and time in the future for a scheduled post';
  }
  if (status === 'PUBLISHED' && (has(body, 'status') || has(body, 'sections'))) {
    const sections = has(body, 'sections') ? cleanSections(body.sections) : cleanSections(isObj(existing?.content) ? existing.content.sections : []);
    if (!sections.some((s) => s.body || s.bullets.length)) errors.sections = 'Write some article content before publishing, or save it as a draft';
  }
  return errors;
}

/* ------------------------------------ write ------------------------------------ */

/** Request body (flat document) -> Prisma data. */
export function mapBlogWrite(body = {}, existing = null, now = new Date()) {
  const errors = validateBlog(body, existing, now);
  if (Object.keys(errors).length) {
    throw new AppError([...new Set(Object.values(errors))].join('. '), 400, { fields: errors });
  }
  const isCreate = !existing;
  const data = {};

  if (isCreate || has(body, 'title')) data.title = text(body.title, 200);
  if (isCreate || has(body, 'slug')) data.slug = text(body.slug).toLowerCase() || blogSlug(body.title);
  if (isCreate || has(body, 'category')) data.category = text(body.category, 60) || existing?.category || null;
  if (has(body, 'tags')) data.tags = cleanTags(body.tags);
  if (has(body, 'excerpt')) data.excerpt = text(body.excerpt, 400) || null;
  if (has(body, 'authorName')) data.authorName = text(body.authorName, 100) || null;
  if (has(body, 'featuredImage')) data.featuredImage = urlOf(body.featuredImage) || null;
  if (isCreate || has(body, 'status')) data.status = normalizeStatus(body.status) || existing?.status || 'DRAFT';
  if (isCreate || has(body, 'visible')) data.visible = has(body, 'visible') ? bool(body.visible) : true;
  if (isCreate || has(body, 'featured')) data.featured = bool(body.featured);
  if (has(body, 'legacyId')) data.legacyId = body.legacyId || null;
  for (const key of ['relatedTrekIds', 'relatedRegionIds', 'relatedCountryIds']) {
    if (has(body, key)) data[key] = [...new Set(strings(body[key], 60, MAX_RELATED))];
  }

  /* content bucket */
  const base = isObj(existing?.content) ? existing.content : {};
  const content = { ...base };
  let contentTouched = false;
  const setContent = (key, value) => {
    content[key] = value;
    contentTouched = true;
  };
  if (has(body, 'sections')) setContent('sections', cleanSections(body.sections));
  if (has(body, 'faqs')) setContent('faqs', cleanFaqs(body.faqs));
  if (has(body, 'featuredImageAlt')) setContent('featuredImageAlt', text(body.featuredImageAlt, 200));
  if (has(body, 'mediaDisplay')) setContent('mediaDisplay', mergeTrekMedia(content.mediaDisplay, body.mediaDisplay));
  if (contentTouched || isCreate) {
    if (JSON.stringify(content).length > MAX_BYTES) throw new AppError('This post has too much content to save.', 413);
    data.content = content;
  }

  /* SEO overrides: only what the editor typed; empty fields fall back to automatic values when read */
  if (isObj(body.seo)) {
    const prev = isObj(existing?.meta) ? existing.meta : {};
    data.meta = {
      ...prev,
      seoTitle: text(body.seo.metaTitle, 120),
      seoDescription: text(body.seo.metaDescription, 320),
      keywords: strings(body.seo.keywords, 100, 20),
      ogImage: urlOf(body.seo.ogImage),
      canonicalUrl: text(body.seo.canonicalUrl, 500),
      noindex: bool(body.seo.noindex),
    };
  }

  /* publishing date: set the first time a post goes live, never overwritten by later edits */
  const status = data.status ?? existing?.status;
  if (has(body, 'publishedAt')) data.publishedAt = parseDate(body.publishedAt);
  else if (status === 'PUBLISHED' && !existing?.publishedAt) data.publishedAt = now;
  if (data.publishedAt === null && status !== 'DRAFT' && status !== 'ARCHIVED') data.publishedAt = now;

  /* derived reading time */
  if (isCreate || has(body, 'sections') || has(body, 'faqs') || has(body, 'excerpt')) {
    const merged = {
      excerpt: has(body, 'excerpt') ? text(body.excerpt, 400) : existing?.excerpt || '',
      sections: content.sections || [],
      faqs: content.faqs || [],
    };
    data.readingMinutes = readingMinutes(postWordCount(merged));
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

/** Prisma row -> flat document for the admin form and the public pages. Raw buckets stay available. */
export function flattenBlog(row) {
  if (!row) return row;
  const content = isObj(row.content) ? row.content : {};
  const meta = isObj(row.meta) ? row.meta : {};

  const doc = {
    ...row,
    category: row.category || '',
    tags: Array.isArray(row.tags) ? row.tags : [],
    excerpt: row.excerpt || '',
    authorName: row.authorName || '',
    featuredImage: row.featuredImage || '',
    featuredImageAlt: content.featuredImageAlt || '',
    sections: cleanSections(content.sections),
    faqs: cleanFaqs(content.faqs),
    ...(isObj(content.mediaDisplay) ? { mediaDisplay: content.mediaDisplay } : {}),
    relatedTrekIds: row.relatedTrekIds || [],
    relatedRegionIds: row.relatedRegionIds || [],
    relatedCountryIds: row.relatedCountryIds || [],
    seo: {
      metaTitle: meta.seoTitle || '',
      metaDescription: meta.seoDescription || '',
      keywords: strings(meta.keywords, 100, 20),
      ogImage: urlOf(meta.ogImage),
      canonicalUrl: meta.canonicalUrl || '',
      noindex: Boolean(meta.noindex),
    },
  };
  return { ...doc, seoEffective: effectiveSeo(doc) };
}

const cardText = (value) => (typeof value === 'string' && value.trim() ? value : undefined);

/**
 * Public blog cards: title, excerpt, image and dates. The article body, FAQs and SEO stay on the post page.
 * French card text is kept so the list can switch language without another request.
 */
export function toBlogCard(item) {
  if (!item) return item;
  const fr = isObj(item.translations?.fr) ? item.translations.fr : null;
  const card = {
    id: item.id,
    _id: item.id,
    slug: item.slug,
    title: item.title,
    excerpt: item.excerpt || '',
    category: item.category || '',
    featuredImage: item.featuredImage || '',
    featuredImageAlt: item.featuredImageAlt || '',
    readingMinutes: item.readingMinutes || 1,
    publishedAt: item.publishedAt || null,
    updatedAt: item.updatedAt || null,
    featured: Boolean(item.featured),
    seo: { noindex: Boolean(item.seo?.noindex) },
  };
  if (fr) {
    const translated = {};
    for (const key of ['title', 'excerpt', 'featuredImageAlt']) {
      const value = cardText(fr[key]);
      if (value) translated[key] = value;
    }
    if (Object.keys(translated).length) card.translations = { fr: translated };
  }
  return card;
}

/** Columns a public card needs. The article JSON is read only to recover the cover alt text. */
export const BLOG_CARD_SELECT = {
  id: true,
  slug: true,
  title: true,
  excerpt: true,
  category: true,
  featuredImage: true,
  readingMinutes: true,
  publishedAt: true,
  updatedAt: true,
  featured: true,
  content: true,
  meta: true,
  translations: true,
};
