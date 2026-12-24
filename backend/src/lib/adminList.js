import { analyzeSeo } from '@tourism/shared';

/**
 * Admin tables and pickers show a handful of fields per row. The full record, with every section and translation,
 * is still what the edit screens load. These views keep the list answers small on a slow connection.
 */

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Only the translated name, which is all a list needs to show the "FR" mark */
const frenchName = (item, key) => (item.translations?.fr?.[key] ? { fr: { [key]: item.translations.fr[key] } } : undefined);

const base = (item) => ({
  id: item.id,
  _id: item.id,
  slug: item.slug,
  status: item.status,
  visible: item.visible,
  featured: item.featured,
  updatedAt: item.updatedAt,
});

export function toAdminCountryRow(c) {
  return {
    ...base(c),
    name: c.name,
    code: c.code,
    image: c.image,
    currency: c.currency,
    flag: c.flag,
    description: c.shortDescription || c.description,
    totalRegions: c.totalRegions,
    stats: c.stats,
  };
}

export function toAdminRegionRow(r) {
  return {
    ...base(r),
    name: r.name,
    image: r.image,
    countryId: r.countryId,
    country: r.country,
    countryLabel: r.countryLabel,
    countryName: r.countryName,
    countrySlug: r.countrySlug,
    shortDescription: r.shortDescription,
    trekCount: r.trekCount,
    tourCount: r.tourCount,
    stats: r.stats,
  };
}

export function toAdminTrekRow(t) {
  return {
    ...base(t),
    title: t.title,
    featuredImage: t.featuredImage,
    // The table falls back to the first gallery photo
    gallery: Array.isArray(t.gallery) ? t.gallery.slice(0, 1) : [],
    country: t.country,
    region: t.region,
    countryName: t.countryName,
    regionName: t.regionName,
    difficulty: t.difficulty,
    durationDays: t.durationDays,
    priceFrom: t.priceFrom,
    currency: t.currency,
    translations: frenchName({ translations: { fr: { title: t.translations?.fr?.title || t.translations?.fr?.shortDescription } } }, 'title'),
    _count: t._count,
  };
}

export function toAdminTourRow(t) {
  return {
    ...base(t),
    title: t.title,
    heroImage: t.heroImage,
    images: Array.isArray(t.images) ? t.images.slice(0, 1) : [],
    type: t.type,
    country: t.country,
    region: t.region,
    countryName: t.countryName,
    regionName: t.regionName,
    description: t.description,
    price: t.price,
    duration: t.duration,
    translations: frenchName(t, 'title'),
  };
}

export function toAdminStyleRow(s) {
  return {
    ...base(s),
    name: s.name,
    category: s.category,
    icon: s.icon,
    description: s.description,
    showInMenu: s.showInMenu,
    translations: frenchName(s, 'name'),
  };
}

export function toAdminTravelInfoRow(g) {
  return {
    ...base(g),
    title: g.title,
    category: g.category,
    shortDescription: g.shortDescription,
    showInMenu: g.showInMenu,
    // The table shows how many sections the guide has
    sections: Array.isArray(g.sections) ? g.sections.length : 0,
    translations: frenchName(g, 'title'),
  };
}

/** The SEO score is worked out here, so the list never has to download every article to show it. */
export function toAdminBlogRow(p) {
  return {
    ...base(p),
    title: p.title,
    category: p.category,
    featuredImage: p.featuredImage,
    readingMinutes: p.readingMinutes,
    publishedAt: p.publishedAt,
    seoScore: analyzeSeo(p).score,
    translations: frenchName(p, 'title'),
  };
}

/** Pickers (country, region, trek…) only need an id and a name. */
export function toOptionRow(item) {
  const row = { id: item.id, _id: item.id, slug: item.slug };
  if (item.name) row.name = item.name;
  if (item.title) row.title = item.title;
  return row;
}

export const isOptionView = (req) => req.query.fields === 'options';

const place = { select: { id: true, name: true, slug: true } };

/** Columns the admin tables actually show. Heavy JSON (itineraries, article bodies) stays on the edit screen. */
export const ADMIN_LIST_SELECT = {
  country: {
    id: true,
    slug: true,
    name: true,
    code: true,
    image: true,
    content: true,
    stats: true,
    status: true,
    visible: true,
    featured: true,
    updatedAt: true,
  },
  region: {
    id: true,
    slug: true,
    name: true,
    countryId: true,
    countryName: true,
    image: true,
    content: true,
    status: true,
    visible: true,
    featured: true,
    updatedAt: true,
    country: place,
    _count: {
      select: {
        treks: { where: { deletedAt: null, visible: true, status: 'PUBLISHED' } },
        tours: { where: { visible: true, status: 'PUBLISHED' } },
      },
    },
  },
  trek: {
    id: true,
    slug: true,
    title: true,
    featuredImage: true,
    gallery: true,
    countryName: true,
    regionName: true,
    difficulty: true,
    durationDays: true,
    priceFrom: true,
    currency: true,
    translations: true,
    status: true,
    visible: true,
    featured: true,
    updatedAt: true,
    country: place,
    region: place,
    _count: { select: { itineraryDays: true, tours: true } },
  },
  tour: {
    id: true,
    slug: true,
    title: true,
    type: true,
    heroImage: true,
    images: true,
    gallery: true,
    content: true,
    pricing: true,
    translations: true,
    status: true,
    visible: true,
    featured: true,
    updatedAt: true,
    country: place,
    region: place,
  },
  travelStyle: {
    id: true,
    slug: true,
    name: true,
    content: true,
    settings: true,
    translations: true,
    status: true,
    visible: true,
    updatedAt: true,
  },
  travelInfo: {
    id: true,
    slug: true,
    title: true,
    category: true,
    content: true,
    sections: true,
    showInMenu: true,
    translations: true,
    status: true,
    visible: true,
    featured: true,
    updatedAt: true,
  },
  blog: {
    id: true,
    slug: true,
    title: true,
    category: true,
    excerpt: true,
    featuredImage: true,
    readingMinutes: true,
    publishedAt: true,
    content: true,
    meta: true,
    translations: true,
    relatedCountryIds: true,
    relatedRegionIds: true,
    relatedTrekIds: true,
    status: true,
    visible: true,
    featured: true,
    updatedAt: true,
  },
};

const TITLE_MODELS = new Set(['trek', 'tour', 'travelInfo', 'blog']);

/** Pickers only need an id, a slug and the label. */
export function adminOptionSelect(modelName) {
  return TITLE_MODELS.has(modelName)
    ? { id: true, slug: true, title: true }
    : { id: true, slug: true, name: true };
}

/** Used by list routes that are not built with createCrudRouter (gallery). */
export function adminRows(items, toRow) {
  return items.map((item) => (isObj(item) ? toRow(item) : item));
}
