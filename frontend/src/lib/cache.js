/**
 * Production-Ready Caching Utility
 * Implements Next.js 13+ App Router caching with stale-while-revalidate
 * SEO optimized and performance-focused
 */

import { unstable_cache } from 'next/cache';

/**
 * Cache configuration constants
 */
export const CACHE_CONFIG = {
  // Short cache (5 minutes) - for frequently changing data
  SHORT: {
    revalidate: 300, // 5 minutes
    tags: ['dynamic']
  },
  
  // Medium cache (1 hour) - for moderately changing data
  MEDIUM: {
    revalidate: 3600, // 1 hour
    tags: ['semi-static']
  },
  
  // Long cache (24 hours) - for rarely changing data
  LONG: {
    revalidate: 86400, // 24 hours
    tags: ['static']
  },
  
  // Very long cache (1 week) - for almost static data
  VERY_LONG: {
    revalidate: 604800, // 7 days
    tags: ['static', 'seo']
  },
  
  // Cache tags for invalidation
  TAGS: {
    COUNTRIES: 'countries',
    REGIONS: 'regions',
    TREKS: 'treks',
    TOURS: 'tours',
    MENU: 'menu',
    GALLERY: 'gallery',
    TRAVEL_STYLES: 'travel-styles',
    TRAVEL_INFO: 'travel-info',
    BLOG: 'blog',
    SEO: 'seo',
    STATIC: 'static'
  }
};

/**
 * Cache a function with Next.js unstable_cache
 * @param {Function} fn - Function to cache
 * @param {Array} keyParts - Parts to build cache key
 * @param {Object} options - Cache options (revalidate, tags)
 * @returns {Function} Cached function
 */
export function createCachedFunction(fn, keyParts = [], options = {}) {
  const {
    revalidate = CACHE_CONFIG.MEDIUM.revalidate,
    tags = CACHE_CONFIG.MEDIUM.tags
  } = options;

  return unstable_cache(
    fn,
    keyParts,
    {
      revalidate,
      tags: ['content', ...(Array.isArray(tags) ? tags : [tags])]
    }
  );
}

/**
 * Cache database queries with automatic serialization
 * @param {Function} queryFn - Database query function
 * @param {string} cacheKey - Unique cache key
 * @param {Object} options - Cache options
 * @returns {Promise} Cached query result
 */
export async function cachedQuery(queryFn, cacheKey, options = {}) {
  const {
    revalidate = CACHE_CONFIG.MEDIUM.revalidate,
    tags = [],
    keyPrefix = 'query-v3' // bump when the API response shape changes
  } = options;

  const fullKey = `${keyPrefix}:${cacheKey}`;
  const cacheTags = Array.isArray(tags) ? tags : [tags];

  return unstable_cache(
    async () => {
      try {
        return await queryFn();
      } catch (error) {
        console.error(`Cache query error for ${fullKey}:`, error);
        throw error;
      }
    },
    [fullKey],
    {
      revalidate,
      // 'content' is cleared after every admin change
      tags: ['content', ...(cacheTags.length > 0 ? cacheTags : [CACHE_CONFIG.TAGS.STATIC])]
    }
  )();
}

/**
 * Cache menu data with proper invalidation tags
 */
export async function getCachedMenuData() {
  const { getMenuData } = await import('@/lib/menuHelper');
  
  return cachedQuery(
    getMenuData,
    'menu-data',
    {
      revalidate: CACHE_CONFIG.MEDIUM.revalidate,
      tags: [CACHE_CONFIG.TAGS.MENU, CACHE_CONFIG.TAGS.COUNTRIES, CACHE_CONFIG.TAGS.REGIONS]
    }
  );
}

/**
 * Cache featured countries
 */
export async function getCachedFeaturedCountries(limit = 3) {
  const { apiGet, withMongoId } = await import('@/lib/apiClient');
  const { serializeBatch } = await import('@/lib/serialization');

  return cachedQuery(
    async () => {
      const data = await apiGet('/countries', { featured: 'true', limit, view: 'card' });
      return serializeBatch(withMongoId(data.items || []));
    },
    `featured-countries-card-${limit}`,
    {
      revalidate: CACHE_CONFIG.MEDIUM.revalidate,
      tags: [CACHE_CONFIG.TAGS.COUNTRIES]
    }
  );
}

/**
 * Cache featured regions
 */
export async function getCachedFeaturedRegions(limit = 6) {
  const { apiGet, withMongoId } = await import('@/lib/apiClient');
  const { serializeBatch } = await import('@/lib/serialization');

  return cachedQuery(
    async () => {
      const data = await apiGet('/regions', { featured: 'true', limit, view: 'card' });
      return serializeBatch(withMongoId(data.items || []));
    },
    `featured-regions-${limit}`,
    {
      revalidate: CACHE_CONFIG.MEDIUM.revalidate,
      tags: [CACHE_CONFIG.TAGS.REGIONS]
    }
  );
}

/**
 * Cache featured treks
 */
export async function getCachedFeaturedTreks(limit = 6) {
  const { apiGet, withMongoId } = await import('@/lib/apiClient');
  const { serializeBatch } = await import('@/lib/serialization');

  return cachedQuery(
    async () => {
      const data = await apiGet('/treks', { featured: 'true', limit, view: 'card' });
      return serializeBatch(withMongoId(data.items || []));
    },
    `featured-treks-${limit}`,
    {
      revalidate: CACHE_CONFIG.MEDIUM.revalidate,
      tags: [CACHE_CONFIG.TAGS.TREKS]
    }
  );
}

/**
 * Cache tours; the home page asks for featured ones only
 */
export async function getCachedTours({ featured = false, limit = 100 } = {}) {
  const { apiGet, withMongoId } = await import('@/lib/apiClient');
  const { serializeBatch } = await import('@/lib/serialization');

  return cachedQuery(
    async () => {
      const data = await apiGet('/tours', { featured: featured ? 'true' : undefined, limit, view: 'card' });
      return serializeBatch(withMongoId(data.items || []));
    },
    `tours-card-${featured ? 'featured' : 'all'}-${limit}`,
    {
      revalidate: CACHE_CONFIG.MEDIUM.revalidate,
      tags: [CACHE_CONFIG.TAGS.TOURS]
    }
  );
}

export async function getCachedFeaturedTreksLegacy(limit = 6) {
  return getCachedFeaturedTreks(limit);
}

/**
 * Cache country data by slug
 */
export async function getCachedCountry(slug) {
  const { apiGet, withMongoId } = await import('@/lib/apiClient');
  const { serializeForClient } = await import('@/lib/serialization');

  return cachedQuery(
    async () => {
      try {
        const data = await apiGet(`/countries/${slug}`);
        return data.item ? serializeForClient(withMongoId(data.item)) : null;
      } catch {
        return null;
      }
    },
    `country-${slug}`,
    {
      revalidate: CACHE_CONFIG.MEDIUM.revalidate,
      tags: [CACHE_CONFIG.TAGS.COUNTRIES, `country-${slug}`]
    }
  );
}

/**
 * Cache region data by slug
 */
export async function getCachedRegion(countrySlug, regionSlug) {
  const { apiGet, withMongoId, itemFromResponse } = await import('@/lib/apiClient');
  const { serializeForClient } = await import('@/lib/serialization');

  return cachedQuery(
    async () => {
      try {
        const data = await apiGet(`/regions/${regionSlug}`);
        const region = withMongoId(itemFromResponse(data));
        if (!region) return null;
        const matchesCountry =
          region.country === countrySlug ||
          region.countrySlug === countrySlug ||
          region.countryRef?.slug === countrySlug ||
          region.countryId?.slug === countrySlug;
        return matchesCountry ? serializeForClient(region) : null;
      } catch {
        return null;
      }
    },
    `region-${countrySlug}-${regionSlug}`,
    {
      revalidate: CACHE_CONFIG.MEDIUM.revalidate,
      tags: [CACHE_CONFIG.TAGS.REGIONS, `region-${countrySlug}-${regionSlug}`]
    }
  );
}

/**
 * Cache trek data by slug
 */
export async function getCachedTrek(countrySlug, regionSlug, trekSlug) {
  const { apiGet, withMongoId, itemFromResponse } = await import('@/lib/apiClient');
  const { serializeForClient } = await import('@/lib/serialization');

  return cachedQuery(
    async () => {
      try {
        const data = await apiGet(`/treks/${trekSlug}`);
        const trek = withMongoId(itemFromResponse(data));
        if (!trek || trek.visible === false) return null;
        const matchesCountry =
          trek.country === countrySlug ||
          trek.countryRef?.slug === countrySlug ||
          trek.countryId?.slug === countrySlug;
        const matchesRegion =
          trek.region === regionSlug ||
          trek.regionRef?.slug === regionSlug ||
          trek.regionId?.slug === regionSlug;
        return matchesCountry && matchesRegion ? serializeForClient(trek) : null;
      } catch {
        return null;
      }
    },
    `trek-${countrySlug}-${regionSlug}-${trekSlug}`,
    {
      revalidate: CACHE_CONFIG.MEDIUM.revalidate,
      tags: [CACHE_CONFIG.TAGS.TREKS, `trek-${countrySlug}-${regionSlug}-${trekSlug}`]
    }
  );
}

/**
 * Cache travel style data by slug
 */
export async function getCachedTravelStyle(slug) {
  const { apiGet, withMongoId, itemFromResponse } = await import('@/lib/apiClient');
  const { serializeForClient } = await import('@/lib/serialization');

  return cachedQuery(
    async () => {
      try {
        const data = await apiGet(`/travel-styles/${slug}`);
        const style = withMongoId(itemFromResponse(data));
        if (!style) return null;
        if (style.visible === false || style.settings?.visible === false) return null;
        return serializeForClient(style);
      } catch {
        return null;
      }
    },
    `travel-style-${slug}`,
    {
      revalidate: CACHE_CONFIG.MEDIUM.revalidate,
      tags: [CACHE_CONFIG.TAGS.TRAVEL_STYLES, `travel-style-${slug}`]
    }
  );
}

function hasTravelStyle(item, styleSlug) {
  const styles = item?.travelStyles;
  if (!Array.isArray(styles)) return false;
  return styles.some((s) => String(s).toLowerCase() === String(styleSlug).toLowerCase());
}

function slugOf(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value.slug || '';
}

function nameOf(value, fallback = '') {
  if (!value) return fallback;
  if (typeof value === 'string') return value;
  return value.name || value.slug || fallback;
}

function countryOption(item) {
  const value = slugOf(item.country) || item.countrySlug || slugOf(item.countryId) || slugOf(item.countryRef);
  if (!value) return null;
  const label = item.countryName || item.countryLabel || item.countryRef?.name || nameOf(item.country, '') || value;
  return { value, label: label === value ? value.replace(/-/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase()) : label };
}

function difficultyValue(item) {
  const raw = item?.difficulty;
  if (!raw || String(raw).toUpperCase() === 'N/A') return '';
  return String(raw);
}

function slimTrekCard(trek) {
  const country = slugOf(trek.country) || trek.countrySlug || '';
  const region = slugOf(trek.region) || trek.regionSlug || '';
  const priceFrom = trek.pricing?.priceFrom || trek.priceFrom || null;
  return {
    _id: trek._id || trek.id,
    id: trek.id || trek._id,
    slug: trek.slug,
    title: trek.title,
    shortDescription: trek.shortDescription || trek.description || '',
    description: trek.shortDescription || trek.description || '',
    featuredImage: trek.featuredImage || trek.image || null,
    country,
    region,
    place: trek.regionName || trek.regionId?.name || trek.regionRef?.name || (typeof trek.place === 'string' && !trek.place.includes('-') ? trek.place : '') || '',
    duration: trek.duration || trek.durationDays || null,
    maxAltitude: trek.maxAltitude || null,
    difficulty: trek.difficulty || '',
    priceFrom,
    pricing: priceFrom ? { priceFrom } : undefined,
    translations: trek.translations || undefined,
  };
}

function slimTourCard(tour) {
  const priceFrom = tour.pricing?.priceFrom || tour.price?.amount || tour.priceFrom || null;
  const days = tour.duration?.days || tour.durationDays || (typeof tour.duration === 'number' ? tour.duration : null);
  return {
    _id: tour._id || tour.id,
    id: tour.id || tour._id,
    slug: tour.slug,
    title: tour.title,
    shortDescription: tour.shortDescription || tour.description || '',
    description: tour.shortDescription || tour.description || '',
    heroImage: tour.heroImage || null,
    featuredImage: tour.heroImage?.url || tour.featuredImage || tour.image || null,
    country: slugOf(tour.country) || tour.countrySlug || '',
    region: slugOf(tour.region) || tour.regionSlug || '',
    place: tour.regionName || tour.regionId?.name || tour.regionRef?.name || tour.countryName || '',
    duration: days,
    difficulty: tour.difficulty || '',
    priceFrom,
    pricing: priceFrom ? { priceFrom } : undefined,
    translations: tour.translations || undefined,
  };
}

function uniqueOptions(items, toOption) {
  const seen = new Map();
  for (const item of items) {
    const option = toOption(item);
    if (!option) continue;
    const key = typeof option === 'string' ? option : option.value;
    if (!key || seen.has(key)) continue;
    seen.set(key, option);
  }
  return [...seen.values()];
}

/**
 * Cache treks by travel style
 */
export async function getCachedTreksByStyle(styleSlug, options = {}) {
  const { apiGet, withMongoId, listFromResponse } = await import('@/lib/apiClient');
  const { serializeBatch } = await import('@/lib/serialization');

  const {
    difficulty = '',
    country = '',
    page = 1,
    limit = 12
  } = options;

  return cachedQuery(
    async () => {
      const data = await apiGet('/treks', { page: 1, limit: 100, view: 'card', travelStyle: styleSlug });
      let all = withMongoId(listFromResponse(data)).filter(
        (t) => hasTravelStyle(t, styleSlug) && t.visible !== false
      );

      const difficulties = uniqueOptions(all, (t) => {
        const value = difficultyValue(t);
        return value ? value.toUpperCase() : null;
      });
      const countries = uniqueOptions(all, countryOption);
      const heroImage = all.find((t) => t.featuredImage)?.featuredImage || null;

      if (difficulty) {
        all = all.filter(
          (t) => String(t.difficulty || '').toLowerCase() === String(difficulty).toLowerCase()
        );
      }
      if (country) {
        all = all.filter((t) => slugOf(t.country).toLowerCase() === String(country).toLowerCase()
          || String(t.countrySlug || '').toLowerCase() === String(country).toLowerCase());
      }

      const total = all.length;
      const start = (Math.max(1, page) - 1) * limit;
      const treks = serializeBatch(all.slice(start, start + limit).map(slimTrekCard));
      const pages = Math.max(1, Math.ceil(total / limit));

      return {
        treks,
        heroImage,
        filters: { difficulties, countries },
        pagination: {
          total,
          page,
          limit,
          pages,
          hasNextPage: page < pages,
          hasPrevPage: page > 1,
        },
      };
    },
    `treks-by-style-v4-${styleSlug}-${difficulty}-${country}-${page}-${limit}`,
    {
      revalidate: CACHE_CONFIG.SHORT.revalidate,
      tags: [CACHE_CONFIG.TAGS.TREKS, CACHE_CONFIG.TAGS.TRAVEL_STYLES, `travel-style-${styleSlug}`]
    }
  );
}

/**
 * Cache tours by travel style
 */
export async function getCachedToursByStyle(styleSlug, options = {}) {
  const { apiGet, withMongoId, listFromResponse } = await import('@/lib/apiClient');
  const { serializeBatch } = await import('@/lib/serialization');

  const {
    difficulty = '',
    country = '',
    page = 1,
    limit = 12
  } = options;

  return cachedQuery(
    async () => {
      const data = await apiGet('/tours', { page: 1, limit: 100, view: 'card', travelStyle: styleSlug });
      let all = withMongoId(listFromResponse(data)).filter((t) => {
        if (!hasTravelStyle(t, styleSlug)) return false;
        if (t.visible === false || t.settings?.visible === false) return false;
        return true;
      });

      const difficulties = uniqueOptions(all, (t) => {
        const value = difficultyValue(t);
        return value ? value.toUpperCase() : null;
      });
      const countries = uniqueOptions(all, countryOption);
      const heroImage = all.find((t) => t.heroImage?.url)?.heroImage?.url || null;

      if (difficulty && difficulty !== 'N/A') {
        all = all.filter(
          (t) => String(t.difficulty || '').toLowerCase() === String(difficulty).toLowerCase()
        );
      }
      if (country) {
        all = all.filter((t) => slugOf(t.country).toLowerCase() === String(country).toLowerCase()
          || String(t.countrySlug || '').toLowerCase() === String(country).toLowerCase());
      }

      const total = all.length;
      const start = (Math.max(1, page) - 1) * limit;
      const serializedTours = serializeBatch(all.slice(start, start + limit).map(slimTourCard))
        .filter((tour) => tour && (tour._id || tour.id));

      const pages = Math.max(1, Math.ceil(total / limit));
      return {
        tours: serializedTours,
        heroImage,
        filters: { difficulties, countries },
        pagination: {
          total,
          page,
          limit,
          pages,
          hasNextPage: page < pages,
          hasPrevPage: page > 1,
        },
      };
    },
    `tours-by-style-v4-${styleSlug}-${difficulty}-${country}-${page}-${limit}`,
    {
      revalidate: CACHE_CONFIG.SHORT.revalidate,
      tags: [CACHE_CONFIG.TAGS.TRAVEL_STYLES, `travel-style-${styleSlug}`]
    }
  );
}

/**
 * Cache related travel styles
 */
export async function getCachedRelatedStyles(currentSlug, category, limit = 12) {
  const { apiGet, withMongoId, listFromResponse } = await import('@/lib/apiClient');
  const { serializeBatch } = await import('@/lib/serialization');

  return cachedQuery(
    async () => {
      const [stylesRes, treksRes, toursRes] = await Promise.all([
        apiGet('/travel-styles', { page: 1, limit: 100 }),
        apiGet('/treks', { page: 1, limit: 100, view: 'card' }),
        apiGet('/tours', { page: 1, limit: 100, view: 'card' }),
      ]);

      const allStyles = withMongoId(listFromResponse(stylesRes)).filter(
        (s) =>
          s.slug !== currentSlug &&
          s.visible !== false &&
          s.settings?.visible !== false &&
          s.settings?.showInMenu !== false
      );

      const treks = withMongoId(listFromResponse(treksRes));
      const tours = withMongoId(listFromResponse(toursRes));

      const featuredStyles = allStyles.filter((s) => s.settings?.featured === true || s.featured === true);
      const nonFeaturedStyles = allStyles.filter((s) => !(s.settings?.featured === true || s.featured === true));

      const sameCategoryFeatured = featuredStyles.filter((s) => (s.category || s.content?.category) === category);
      const differentCategoryFeatured = featuredStyles.filter((s) => (s.category || s.content?.category) !== category);
      const sameCategoryNonFeatured = nonFeaturedStyles.filter((s) => (s.category || s.content?.category) === category);
      const differentCategoryNonFeatured = nonFeaturedStyles.filter((s) => (s.category || s.content?.category) !== category);

      const combinedStyles = [
        ...sameCategoryFeatured,
        ...differentCategoryFeatured,
        ...sameCategoryNonFeatured,
        ...differentCategoryNonFeatured,
      ].slice(0, limit);

      const relatedStyles = combinedStyles.map((style) => {
        const styleTreks = treks.filter((t) => hasTravelStyle(t, style.slug) && t.visible !== false);
        const styleTours = tours.filter(
          (t) => hasTravelStyle(t, style.slug) && t.visible !== false && t.settings?.visible !== false
        );
        const trekCount = styleTreks.length;
        const tourCount = styleTours.length;
        const fallbackImage =
          styleTreks.find((t) => t.featuredImage)?.featuredImage ||
          styleTours.find((t) => t.heroImage?.url)?.heroImage?.url ||
          null;

        return {
          _id: style._id || style.id,
          slug: style.slug,
          name: style.name,
          category: style.category || style.content?.category || style.settings?.category || 'Other',
          description:
            style.description ||
            style.shortDescription ||
            style.content?.description ||
            style.tagline ||
            '',
          translations: style.translations || undefined,
          trekCount,
          tourCount,
          totalCount: trekCount + tourCount,
          featured: style.settings?.featured || style.featured || false,
          heroImage: style.hero?.image?.url || fallbackImage,
          heroImageAlt: style.hero?.image?.alt || style.name || 'Travel Style',
        };
      });

      return serializeBatch(relatedStyles);
    },
    `related-styles-v2-${currentSlug}-${category}-${limit}`,
    {
      revalidate: CACHE_CONFIG.SHORT.revalidate,
      tags: [
        CACHE_CONFIG.TAGS.TRAVEL_STYLES,
        `travel-style-${currentSlug}`,
        `related-styles-${currentSlug}`
      ]
    }
  );
}

/**
 * Cache treks by region
 */
export async function getCachedRegionTreks(countrySlug, regionSlug) {
  const { apiGet, withMongoId, listFromResponse, itemFromResponse } = await import('@/lib/apiClient');
  const { serializeBatch } = await import('@/lib/serialization');

  return cachedQuery(
    async () => {
      let regionId;
      try {
        const regionRes = await apiGet(`/regions/${regionSlug}`);
        const region = withMongoId(itemFromResponse(regionRes));
        regionId = region?.id || region?._id;
      } catch {
        regionId = undefined;
      }

      const query = { page: 1, limit: 100, view: 'card' };
      if (regionId) query.regionId = regionId;

      const data = await apiGet('/treks', query);
      const treks = withMongoId(listFromResponse(data)).filter((t) => {
        if (t.visible === false) return false;
        const c = t.country || t.countryRef?.slug || t.countryId?.slug;
        const r = t.region || t.regionRef?.slug || t.regionId?.slug;
        return (
          (!countrySlug || String(c) === String(countrySlug)) &&
          (!regionSlug || String(r) === String(regionSlug) || String(t.regionId) === String(regionId))
        );
      });

      return serializeBatch(treks);
    },
    `region-treks-${countrySlug}-${regionSlug}`,
    {
      revalidate: CACHE_CONFIG.MEDIUM.revalidate,
      tags: [CACHE_CONFIG.TAGS.TREKS, CACHE_CONFIG.TAGS.REGIONS, `region-${countrySlug}-${regionSlug}`]
    }
  );
}

/**
 * Cards of the published tours linked to a region
 */
export async function getCachedRegionTours(regionId) {
  const { apiGet, withMongoId, listFromResponse } = await import('@/lib/apiClient');
  const { serializeBatch } = await import('@/lib/serialization');
  const { mediaPath } = await import('@/lib/mediaPath');

  if (!regionId) return [];
  return cachedQuery(
    async () => {
      const data = await apiGet('/tours', { regionId, limit: 100, view: 'card' });
      const tours = withMongoId(listFromResponse(data)).filter((tour) => tour.visible !== false);
      return serializeBatch(
        tours.map((tour) => {
          const card = slimTourCard(tour);
          return {
            ...card,
            shortDescription: undefined, // `description` is the text that has a French version
            place: undefined, // every card is in this region
            difficulty: difficultyValue(tour),
            featuredImage: mediaPath(card.featuredImage || '') || null,
          };
        })
      );
    },
    `region-tours-${regionId}`,
    {
      revalidate: CACHE_CONFIG.MEDIUM.revalidate,
      tags: [CACHE_CONFIG.TAGS.TOURS, CACHE_CONFIG.TAGS.REGIONS]
    }
  );
}

/**
 * Cache region gallery data
 */
export async function getCachedRegionGallery(regionId) {
  const { getGalleryData } = await import('@/lib/menuHelper');
  const { serializeForClient } = await import('@/lib/serialization');
  
  return cachedQuery(
    async () => {
      const galleryData = await getGalleryData({
        entityType: 'region',
        entityId: regionId
      });
      
      const regionGallery = galleryData?.success ? galleryData.data[0] : null;
      return regionGallery ? serializeForClient(regionGallery) : null;
    },
    `region-gallery-${regionId}`,
    {
      revalidate: CACHE_CONFIG.MEDIUM.revalidate,
      tags: [CACHE_CONFIG.TAGS.GALLERY, `region-${regionId}`]
    }
  );
}

const TREK_PAGE_SIZE = 9;
const REGION_PAGE_SIZE = 9;
const REGION_CARD_LIMIT = 100;
const REGION_SORTS = new Set(['name', 'treks', 'altitude']);
const TREK_SORTS = {
  name: { sort: 'title', dir: 'asc' },
  duration: { sort: 'days', dir: 'asc' },
  altitude: { sort: 'altitude', dir: 'desc' },
  price: { sort: 'price', dir: 'asc' },
};

function trekSort(sort) {
  return TREK_SORTS[sort] || TREK_SORTS.name;
}

function slimRegionCard(region) {
  const country = slugOf(region.country) || region.countrySlug || '';
  return {
    slug: region.slug,
    name: region.name,
    image: region.image || region.featuredImage || null,
    country,
    shortDescription: region.shortDescription || region.description || '',
    trekCount: region.trekCount || region.stats?.totalTreks || 0,
    translations: region.translations || undefined,
  };
}

function slimRegionIndexCard(region) {
  const country = slugOf(region.country) || region.countrySlug || '';
  const translations = region.translations && typeof region.translations === 'object'
    ? Object.fromEntries(
        Object.entries(region.translations).map(([language, text]) => [
          language,
          {
            name: text?.name,
            shortDescription: text?.shortDescription || text?.description,
          },
        ])
      )
    : undefined;
  return {
    slug: region.slug,
    name: region.name,
    image: region.image || region.featuredImage || null,
    country,
    countryName: region.countryName || region.countryLabel || nameOf(region.country, ''),
    shortDescription: region.shortDescription || region.description || '',
    trekCount: Number(region.trekCount || region.stats?.totalTreks || 0) || 0,
    accessibility: String(region.accessibility || '').toLowerCase(),
    altitudeMax: Number(region.altitude?.max || 0) || 0,
    featured: Boolean(region.featured),
    translations,
  };
}

function compareRegions(sort) {
  if (sort === 'treks') return (a, b) => b.trekCount - a.trekCount || a.name.localeCompare(b.name);
  if (sort === 'altitude') return (a, b) => b.altitudeMax - a.altitudeMax || a.name.localeCompare(b.name);
  return (a, b) => a.name.localeCompare(b.name);
}

async function fetchRegionCards(apiGet, listFromResponse, withMongoId) {
  const first = await apiGet('/regions', { page: 1, limit: REGION_CARD_LIMIT, view: 'card', sort: 'name', dir: 'asc' });
  const items = withMongoId(listFromResponse(first));
  const pages = Math.max(1, Number(first.pages) || 1);
  for (let page = 2; page <= pages; page += 1) {
    const next = await apiGet('/regions', { page, limit: REGION_CARD_LIMIT, view: 'card', sort: 'name', dir: 'asc' });
    items.push(...withMongoId(listFromResponse(next)));
  }
  return items;
}

/**
 * Public regions index. One slim card list is enough to filter, sort and page
 * without downloading full region records or running a trek aggregate.
 */
export async function getCachedRegionIndex(options = {}) {
  const { apiGet, withMongoId, listFromResponse } = await import('@/lib/apiClient');
  const { serializeBatch } = await import('@/lib/serialization');
  const { mediaPath } = await import('@/lib/mediaPath');

  const page = Math.max(1, Number(options.page) || 1);
  const country = String(options.country || '').toLowerCase();
  const accessibility = String(options.accessibility || '').toLowerCase();
  const featured = options.featured === 'true' || options.featured === true;
  const sort = REGION_SORTS.has(options.sort) ? options.sort : 'name';

  return cachedQuery(
    async () => {
      const [rawRegions, trekFiltersRes, featuredTreksRes] = await Promise.all([
        fetchRegionCards(apiGet, listFromResponse, withMongoId),
        apiGet('/treks/filters').catch(() => ({ data: {} })),
        apiGet('/treks', { featured: 'true', limit: 6, view: 'card', sort: 'title', dir: 'asc' }),
      ]);

      const allRegions = serializeBatch(rawRegions).map((region) => {
        const card = slimRegionIndexCard(region);
        return { ...card, image: mediaPath(card.image || '') || null };
      });

      const countries = [];
      const seenCountries = new Set();
      const accessSet = new Set();
      for (const region of allRegions) {
        if (region.country && !seenCountries.has(region.country)) {
          seenCountries.add(region.country);
          countries.push({ slug: region.country, name: region.countryName || region.country });
        }
        if (region.accessibility) accessSet.add(region.accessibility);
      }
      countries.sort((a, b) => a.name.localeCompare(b.name));

      let filtered = allRegions;
      if (country) filtered = filtered.filter((region) => region.country === country);
      if (accessibility) filtered = filtered.filter((region) => region.accessibility === accessibility);
      if (featured) filtered = filtered.filter((region) => region.featured);
      filtered = [...filtered].sort(compareRegions(sort));

      const total = filtered.length;
      const pages = Math.max(1, Math.ceil(total / REGION_PAGE_SIZE) || 1);
      const currentPage = Math.min(page, pages);
      const start = (currentPage - 1) * REGION_PAGE_SIZE;
      const regions = filtered.slice(start, start + REGION_PAGE_SIZE);

      const trekFilters = trekFiltersRes?.data || {};
      const treks = serializeBatch(withMongoId(listFromResponse(featuredTreksRes))).map((trek) => {
        const card = slimTrekCard(trek);
        return {
          ...card,
          featuredImage: mediaPath(trek.featuredImage || trek.image || '') || null,
        };
      });

      const heroImage =
        allRegions.find((region) => region.featured && region.image)?.image ||
        allRegions.find((region) => region.image)?.image ||
        treks[0]?.featuredImage ||
        null;

      return {
        regions,
        treks,
        filters: {
          countries,
          accessibility: [...accessSet].sort(),
        },
        stats: {
          regions: allRegions.length,
          treks: Number(trekFilters.total) || allRegions.reduce((sum, region) => sum + region.trekCount, 0),
          countries: countries.length,
          featured: allRegions.filter((region) => region.featured).length,
        },
        heroImage,
        pagination: {
          page: currentPage,
          limit: REGION_PAGE_SIZE,
          total,
          pages,
          hasNextPage: currentPage < pages,
          hasPrevPage: currentPage > 1,
        },
        query: { page: currentPage, country, accessibility, featured, sort },
      };
    },
    `region-index-v1-${page}-${country}-${accessibility}-${featured}-${sort}`,
    {
      revalidate: CACHE_CONFIG.SHORT.revalidate,
      tags: [CACHE_CONFIG.TAGS.TREKS, CACHE_CONFIG.TAGS.REGIONS, CACHE_CONFIG.TAGS.COUNTRIES],
    }
  );
}

/**
 * Paginated public trek index. The API returns one card page plus filter options,
 * so /treks does not download every trek record.
 */
export async function getCachedTrekIndex(options = {}) {
  const { apiGet, withMongoId, listFromResponse } = await import('@/lib/apiClient');
  const { serializeBatch } = await import('@/lib/serialization');
  const { mediaPath } = await import('@/lib/mediaPath');

  const page = Math.max(1, Number(options.page) || 1);
  const country = options.country || '';
  const region = options.region || '';
  const difficulty = options.difficulty || '';
  const featured = options.featured === 'true' || options.featured === true;
  const sort = TREK_SORTS[options.sort] ? options.sort : 'name';
  const sortQuery = trekSort(sort);

  return cachedQuery(
    async () => {
      const listQuery = {
        page,
        limit: TREK_PAGE_SIZE,
        view: 'card',
        sort: sortQuery.sort,
        dir: sortQuery.dir,
      };
      if (country) listQuery.country = country;
      if (region) listQuery.region = region;
      if (difficulty) listQuery.difficulty = difficulty;
      if (featured) listQuery.featured = 'true';

      const [list, filtersRes, regionsRes, heroRes] = await Promise.all([
        apiGet('/treks', listQuery),
        apiGet('/treks/filters'),
        apiGet('/regions', { featured: 'true', limit: 6, view: 'card' }),
        apiGet('/treks', { featured: 'true', limit: 1, view: 'card', sort: 'title', dir: 'asc' }),
      ]);

      const filters = filtersRes?.data || {};
      const treks = serializeBatch(withMongoId(listFromResponse(list))).map((trek) => ({
        ...slimTrekCard(trek),
        featuredImage: mediaPath(trek.featuredImage || trek.image || '') || null,
        featured: Boolean(trek.featured),
      }));
      const heroTrek = withMongoId(listFromResponse(heroRes))[0];
      const regions = serializeBatch(withMongoId(listFromResponse(regionsRes)))
        .map((item) => {
          const card = slimRegionCard(item);
          return { ...card, image: mediaPath(card.image || '') || null };
        })
        .filter((item) => item.trekCount > 0);

      const total = Number(list.total) || 0;
      const currentPage = Number(list.page) || page;
      const limit = Number(list.limit) || TREK_PAGE_SIZE;
      const pages = Number(list.pages) || Math.max(1, Math.ceil(total / limit) || 1);

      return {
        treks,
        filters: {
          difficulties: filters.difficulties || [],
          countries: filters.countries || [],
          regions: filters.regions || [],
        },
        stats: {
          treks: Number(filters.total) || total,
          featured: Number(filters.featured) || 0,
          regions: (filters.regions || []).length,
          countries: (filters.countries || []).length,
        },
        regions,
        heroImage: mediaPath(heroTrek?.featuredImage || treks[0]?.featuredImage || '') || null,
        pagination: {
          page: currentPage,
          limit,
          total,
          pages,
          hasNextPage: Boolean(list.hasNextPage) || currentPage < pages,
          hasPrevPage: Boolean(list.hasPrevPage) || currentPage > 1,
        },
        query: { page: currentPage, country, region, difficulty, featured, sort },
      };
    },
    `trek-index-v2-${page}-${country}-${region}-${difficulty}-${featured}-${sort}`,
    {
      revalidate: CACHE_CONFIG.SHORT.revalidate,
      tags: [CACHE_CONFIG.TAGS.TREKS, CACHE_CONFIG.TAGS.REGIONS, CACHE_CONFIG.TAGS.COUNTRIES],
    }
  );
}

/**
 * Generate cache-aware response headers
 * @param {Object} options - Cache options
 * @returns {Object} Headers object
 */
export function getCacheHeaders(options = {}) {
  const {
    maxAge = 3600, // 1 hour default
    staleWhileRevalidate = 86400, // 24 hours
    public: isPublic = true,
    immutable = false
  } = options;

  const cacheControl = [
    isPublic ? 'public' : 'private',
    `max-age=${maxAge}`,
    `stale-while-revalidate=${staleWhileRevalidate}`,
    immutable ? 'immutable' : ''
  ].filter(Boolean).join(', ');

  return {
    'Cache-Control': cacheControl,
    'X-Cache-Status': 'HIT'
  };
}

