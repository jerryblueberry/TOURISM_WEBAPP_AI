import { mergeTrekMedia, trekMediaErrors } from '@tourism/shared';
import { AppError } from '../../lib/errors.js';
import { normalizeStatus } from '../regions/region.mapper.js';

/**
 * TravelStyle <-> database mapping.
 *
 * The admin form and the public pages use one flat document (`tagline`, `description`,
 * `hero.title`, `whyChoose.reasons`, `seo.metaTitle` …). The table stores it as:
 *
 *   columns          name, slug, status, visible, translations
 *   hero (JSON)      { title, subtitle, image: { url, alt }, overlayOpacity }
 *   content (JSON)   { tagline, description, shortDescription, longDescription, features[],
 *                      whyChoose: { title, reasons[] }, faqs[], seo: {...},
 *                      mediaDisplay (how the gallery photos look) }
 *   settings (JSON)  { category, icon, featured, showInMenu, order, visible }
 *
 * Writes only touch the keys present in the request (a `{ visible: false }` PATCH leaves the rest
 * alone) and validation only covers the touched keys. `flattenTravelStyle` reverses the mapping for
 * every API read and also understands the seeded shape (`content.shortDescription`).
 *
 * The CRUD router injects `content: existing.content` into every update body; this mapper ignores
 * `body.content` and always starts from the stored row.
 */

export const STYLE_CATEGORIES = [
  'Adventure',
  'Cultural',
  'Comfort',
  'Nature',
  'Family Adventure',
  'Specialty',
  'Premium',
  'Group',
  'Other',
];

/** Icon names the public navbar can draw (see CompactAppealingNavbar `iconMap`). */
export const STYLE_ICONS = [
  'Mountain',
  'Compass',
  'Leaf',
  'Users',
  'Heart',
  'Star',
  'Sparkles',
  'Camera',
  'Globe',
  'Shield',
  'Award',
  'Zap',
  'TrendingUp',
  'MapPin',
  'BookOpen',
];

export const MAX_BYTES = 300_000;
const MAX_FEATURES = 12;
const MAX_REASONS = 12;
const MAX_FAQS = 40;
const MAX_TEXT = 20_000;
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const text = (v, max = MAX_TEXT) => (v === undefined || v === null ? '' : String(v).trim().slice(0, max));
const strings = (v, max = 200, limit = 100) =>
  (Array.isArray(v) ? v : [])
    .map((s) => text(s, max))
    .filter(Boolean)
    .slice(0, limit);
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

/** "adventure", "ADVENTURE", "family adventure" -> the canonical category name, or '' if unknown. */
export function canonicalCategory(value) {
  const key = String(value || '').trim().toLowerCase();
  if (!key) return '';
  if (key === 'others') return 'Other';
  return STYLE_CATEGORIES.find((c) => c.toLowerCase() === key) || '';
}

/* --------------------------------- sanitizers -------------------------------- */

/** Features were plain strings in the form and `{ title }` objects in older data; both are read. */
const cleanFeatures = (list) =>
  (Array.isArray(list) ? list : [])
    .map((f) => (isObj(f) ? text(f.title ?? f.name ?? f.description, 120) : text(f, 120)))
    .filter(Boolean)
    .slice(0, MAX_FEATURES);

const cleanReasons = (list) =>
  (Array.isArray(list) ? list : [])
    .filter(isObj)
    .slice(0, MAX_REASONS)
    .map((r) => ({ title: text(r.title, 150), description: text(r.description, 1000) }))
    .filter((r) => r.title || r.description);

const cleanFaqs = (list) =>
  (Array.isArray(list) ? list : [])
    .filter(isObj)
    .slice(0, MAX_FAQS)
    .map((f) => ({ question: text(f.question, 500), answer: text(f.answer) }))
    .filter((f) => f.question || f.answer);

/* ---------------------------------- validation ---------------------------------- */

/** Validates only what the request touches. Returns `{ path: message }`. */
export function validateTravelStyle(body, existing) {
  const errors = {};
  const isCreate = !existing;

  if (isCreate || has(body, 'name')) {
    if (!text(body.name)) errors.name = 'Enter the style name';
    else if (text(body.name).length > 120) errors.name = 'Name must be 120 characters or fewer';
  }
  if (isCreate || has(body, 'slug')) {
    const slug = text(body.slug).toLowerCase();
    if (!slug) errors.slug = 'Enter a URL slug';
    else if (!SLUG_RE.test(slug)) errors.slug = 'Use lowercase letters, numbers and single hyphens only';
  }
  if (has(body, 'category') && (isCreate || body.category !== (existing?.settings?.category ?? undefined))) {
    if (!canonicalCategory(body.category)) errors.category = 'Choose a category';
  } else if (isCreate && !has(body, 'category')) {
    errors.category = 'Choose a category';
  }
  if (has(body, 'icon') && body.icon && body.icon !== existing?.settings?.icon && !STYLE_ICONS.includes(String(body.icon))) errors.icon = 'Choose an icon from the list';
  if (has(body, 'tagline') && text(body.tagline).length > 200) errors.tagline = 'Tagline must be 200 characters or fewer';
  if (has(body, 'description') && text(body.description).length > 400) errors.description = 'Short description must be 400 characters or fewer';
  if (isObj(body.hero)) {
    if (has(body.hero, 'image')) {
      const url = urlOf(body.hero.image);
      if (url && !isImageSrc(url)) errors['hero.image'] = 'Hero image must be an uploaded image or a full link';
    }
    if (text(body.hero.title).length > 150) errors['hero.title'] = 'Hero title must be 150 characters or fewer';
    if (text(body.hero.subtitle).length > 300) errors['hero.subtitle'] = 'Hero subtitle must be 300 characters or fewer';
  }
  if (Array.isArray(body.features) && body.features.length > MAX_FEATURES) errors.features = `A style can have at most ${MAX_FEATURES} highlights`;
  if (isObj(body.whyChoose) && Array.isArray(body.whyChoose.reasons) && body.whyChoose.reasons.length > MAX_REASONS) {
    errors['whyChoose.reasons'] = `A style can have at most ${MAX_REASONS} reasons`;
  }
  if (Array.isArray(body.faqs) && body.faqs.length > MAX_FAQS) errors.faqs = `A style can have at most ${MAX_FAQS} questions`;
  if (has(body, 'mediaDisplay')) Object.assign(errors, trekMediaErrors(body.mediaDisplay, ['photos']));
  if (isObj(body.seo)) {
    if (text(body.seo.metaTitle).length > 120) errors['seo.metaTitle'] = 'SEO title must be 120 characters or fewer';
    if (text(body.seo.metaDescription).length > 320) errors['seo.metaDescription'] = 'SEO description must be 320 characters or fewer';
    const og = urlOf(body.seo.ogImage);
    if (og && !isImageSrc(og)) errors['seo.ogImage'] = 'Enter a full link starting with http:// or https://';
  }
  const order = has(body, 'menuOrder') ? body.menuOrder : body['settings.order'];
  if (order !== undefined) {
    const n = Number(order);
    if (!Number.isFinite(n) || n < 0 || n > 100000) errors.menuOrder = 'Order must be a number from 0 to 100000';
  }
  return errors;
}

/* ------------------------------------ write ------------------------------------ */

/** Older callers send `{ 'settings.featured': true }`; read those without wiping anything. */
const legacySetting = (body, key) => (has(body, `settings.${key}`) ? body[`settings.${key}`] : undefined);

/** Request body (flat document) -> Prisma data. */
export function mapTravelStyleWrite(body = {}, existing = null) {
  const errors = validateTravelStyle(body, existing);
  if (Object.keys(errors).length) {
    throw new AppError([...new Set(Object.values(errors))].join('. '), 400, { fields: errors });
  }
  const isCreate = !existing;
  const data = {};

  if (isCreate || has(body, 'name')) data.name = text(body.name, 120);
  if (isCreate || has(body, 'slug')) data.slug = text(body.slug).toLowerCase();
  if (isCreate || has(body, 'status')) data.status = normalizeStatus(body.status) || existing?.status || 'PUBLISHED';
  if (isCreate || has(body, 'visible')) data.visible = has(body, 'visible') ? bool(body.visible) : true;
  if (has(body, 'legacyId')) data.legacyId = body.legacyId || null;
  if (!has(body, 'visible') && legacySetting(body, 'visible') !== undefined) data.visible = bool(legacySetting(body, 'visible'));

  /* settings bucket */
  const settings = { ...(isObj(existing?.settings) ? existing.settings : {}) };
  let settingsTouched = false;
  const setSetting = (key, value) => {
    settings[key] = value;
    settingsTouched = true;
  };
  if (has(body, 'category')) setSetting('category', canonicalCategory(body.category) || existing?.settings?.category || 'Other');
  if (has(body, 'icon')) setSetting('icon', text(body.icon, 40) || 'Star');
  const featured = has(body, 'featured') ? body.featured : legacySetting(body, 'featured');
  if (featured !== undefined) setSetting('featured', bool(featured));
  const showInMenu = has(body, 'showInMenu') ? body.showInMenu : legacySetting(body, 'showInMenu');
  if (showInMenu !== undefined) setSetting('showInMenu', bool(showInMenu));
  const order = has(body, 'menuOrder') ? body.menuOrder : legacySetting(body, 'order');
  if (order !== undefined) setSetting('order', Math.max(0, toInt(order)));
  // Public readers still look at settings.visible, so keep it in step with the column.
  if (data.visible !== undefined) setSetting('visible', data.visible);
  if (isCreate) {
    if (settings.icon === undefined) setSetting('icon', 'Star');
    if (settings.showInMenu === undefined) setSetting('showInMenu', true);
    if (settings.featured === undefined) setSetting('featured', false);
    if (settings.order === undefined) setSetting('order', 0);
  }
  if (settingsTouched) data.settings = settings;

  /* content bucket */
  const content = { ...(isObj(existing?.content) ? existing.content : {}) };
  let contentTouched = false;
  const setContent = (key, value) => {
    content[key] = value;
    contentTouched = true;
  };
  if (has(body, 'tagline')) setContent('tagline', text(body.tagline, 200));
  if (has(body, 'description')) {
    const short = text(body.description, 400);
    setContent('description', short);
    // The menu and older readers look at shortDescription; keep both identical.
    setContent('shortDescription', short);
  }
  if (has(body, 'longDescription')) setContent('longDescription', text(body.longDescription));
  if (has(body, 'features')) setContent('features', cleanFeatures(body.features));
  if (isObj(body.whyChoose)) {
    const base = isObj(content.whyChoose) ? content.whyChoose : {};
    const next = { ...base };
    if (has(body.whyChoose, 'title')) next.title = text(body.whyChoose.title, 150);
    if (has(body.whyChoose, 'reasons')) next.reasons = cleanReasons(body.whyChoose.reasons);
    setContent('whyChoose', next);
  }
  if (has(body, 'faqs')) setContent('faqs', cleanFaqs(body.faqs));
  if (has(body, 'mediaDisplay')) setContent('mediaDisplay', mergeTrekMedia(content.mediaDisplay, body.mediaDisplay));
  if (isObj(body.seo)) {
    const base = isObj(content.seo) ? content.seo : {};
    setContent('seo', {
      ...base,
      metaTitle: text(body.seo.metaTitle, 120),
      metaDescription: text(body.seo.metaDescription, 320),
      keywords: strings(body.seo.keywords, 100),
      ogImage: urlOf(body.seo.ogImage),
    });
  }
  if (contentTouched || isCreate) {
    if (JSON.stringify(content).length > MAX_BYTES) throw new AppError('This style has too much content to save.', 413);
    data.content = content;
  }

  /* hero bucket */
  if (isObj(body.hero) || isCreate) {
    const base = isObj(existing?.hero) ? existing.hero : {};
    const hero = { ...base };
    const src = isObj(body.hero) ? body.hero : {};
    if (has(src, 'title')) hero.title = text(src.title, 150);
    if (has(src, 'subtitle')) hero.subtitle = text(src.subtitle, 300);
    if (has(src, 'image')) {
      const prev = isObj(base.image) ? base.image : {};
      hero.image = { ...prev, url: urlOf(src.image), alt: text(src.image?.alt, 200) || prev.alt || data.name || existing?.name || '' };
    }
    if (has(src, 'overlayOpacity')) {
      const n = Number(src.overlayOpacity);
      if (Number.isFinite(n)) hero.overlayOpacity = Math.min(1, Math.max(0, n));
    }
    data.hero = hero;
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
export function flattenTravelStyle(row) {
  if (!row) return row;
  const content = isObj(row.content) ? row.content : {};
  const settings = isObj(row.settings) ? row.settings : {};
  const hero = isObj(row.hero) ? row.hero : {};
  const seo = isObj(content.seo) ? content.seo : {};
  const whyChoose = isObj(content.whyChoose) ? content.whyChoose : {};
  const image = isObj(hero.image) ? hero.image : { url: urlOf(hero.image) };

  const description = content.description || content.shortDescription || '';
  return {
    ...row,
    category: canonicalCategory(settings.category ?? content.category) || 'Other',
    icon: settings.icon || 'Star',
    tagline: content.tagline || '',
    description,
    shortDescription: description,
    longDescription: content.longDescription || '',
    hero: {
      ...hero,
      title: hero.title || '',
      subtitle: hero.subtitle || '',
      image: { url: urlOf(image), alt: image.alt || row.name },
    },
    features: cleanFeatures(content.features),
    whyChoose: { title: whyChoose.title || '', reasons: cleanReasons(whyChoose.reasons) },
    faqs: cleanFaqs(content.faqs),
    ...(isObj(content.mediaDisplay) ? { mediaDisplay: content.mediaDisplay } : {}),
    seo: {
      metaTitle: seo.metaTitle || '',
      metaDescription: seo.metaDescription || '',
      keywords: strings(seo.keywords, 100),
      ogImage: { url: urlOf(seo.ogImage) },
    },
    featured: Boolean(settings.featured),
    showInMenu: settings.showInMenu !== false,
    menuOrder: Number(settings.order) || 0,
    // Older readers check settings.visible; the column is the source of truth.
    settings: { ...settings, visible: row.visible !== false },
  };
}

const STYLE_CARD_TEXT = ['name', 'description', 'shortDescription', 'tagline'];

/** Public list card: photo, category, and the short copy the styles page shows. */
export function toTravelStyleCard(row) {
  const style = flattenTravelStyle(row);
  const translations = style.translations && typeof style.translations === 'object' ? style.translations : {};
  return {
    id: style.id,
    _id: style.id,
    slug: style.slug,
    name: style.name,
    description: style.description,
    shortDescription: style.shortDescription,
    tagline: style.tagline,
    category: style.category,
    icon: style.icon,
    featured: style.featured,
    menuOrder: style.menuOrder,
    visible: style.visible !== false,
    hero: { image: style.hero?.image || { url: '', alt: style.name } },
    settings: { featured: Boolean(style.featured), visible: style.visible !== false, category: style.category },
    translations: Object.fromEntries(
      Object.entries(translations)
        .filter(([, text]) => text && typeof text === 'object')
        .map(([language, text]) => [
          language,
          Object.fromEntries(STYLE_CARD_TEXT.filter((key) => text[key]).map((key) => [key, text[key]])),
        ])
    ),
  };
}

export const TRAVEL_STYLE_CARD_SELECT = {
  id: true,
  slug: true,
  name: true,
  hero: true,
  content: true,
  settings: true,
  translations: true,
  status: true,
  visible: true,
  updatedAt: true,
};
