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
    keyPrefix = 'query-v2' // bump when the API response shape changes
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
      const data = await apiGet('/countries', { featured: 'true', limit });
      return serializeBatch(withMongoId(data.items || []));
    },
    `featured-countries-${limit}`,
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
      const data = await apiGet('/tours', { featured: featured ? 'true' : undefined, limit });
      return serializeBatch(withMongoId(data.items || []));
    },
    `tours-${featured ? 'featured' : 'all'}-${limit}`,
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
      const data = await apiGet('/treks', { page: 1, limit: 100, view: 'card' });
      let all = withMongoId(listFromResponse(data)).filter(
        (t) => hasTravelStyle(t, styleSlug) && t.visible !== false
      );

      const difficulties = [...new Set(all.map((t) => t.difficulty).filter(Boolean))];
      const countries = [
        ...new Set(
          all
            .map((t) => t.country || t.countrySlug || t.countryRef?.slug || t.countryId?.slug)
            .filter(Boolean)
        ),
      ];

      if (difficulty) {
        all = all.filter(
          (t) => String(t.difficulty || '').toLowerCase() === String(difficulty).toLowerCase()
        );
      }
      if (country) {
        all = all.filter((t) => {
          const c = t.country || t.countrySlug || t.countryRef?.slug || t.countryId?.slug;
          return String(c || '').toLowerCase() === String(country).toLowerCase();
        });
      }

      const total = all.length;
      const start = (Math.max(1, page) - 1) * limit;
      const treks = serializeBatch(all.slice(start, start + limit));
      const pages = Math.max(1, Math.ceil(total / limit));

      return {
        treks,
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
    `treks-by-style-${styleSlug}-${difficulty}-${country}-${page}-${limit}`,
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
      const data = await apiGet('/tours', { page: 1, limit: 100 });
      let all = withMongoId(listFromResponse(data)).filter((t) => {
        if (!hasTravelStyle(t, styleSlug)) return false;
        if (t.visible === false || t.settings?.visible === false) return false;
        return true;
      });

      const difficulties = [
        ...new Set(all.map((t) => t.difficulty).filter((d) => d && d !== 'N/A')),
      ];
      const countries = [
        ...new Set(
          all
            .map((t) => t.country || t.countryId?.slug || t.countryId?.name || t.countryRef?.slug)
            .filter(Boolean)
        ),
      ];

      if (difficulty && difficulty !== 'N/A') {
        all = all.filter(
          (t) => String(t.difficulty || '').toLowerCase() === String(difficulty).toLowerCase()
        );
      }
      if (country) {
        all = all.filter((t) => {
          const c = t.country || t.countryId?.slug || t.countryRef?.slug;
          return String(c || '').toLowerCase() === String(country).toLowerCase();
        });
      }

      const safeIdToString = (id) => {
        if (!id) return null;
        if (typeof id === 'string') return id;
        if (typeof id.toString === 'function') return id.toString();
        return String(id);
      };

      const safeSerializeRef = (ref) => {
        if (!ref) return null;
        if (typeof ref === 'string') return { _id: ref, name: null, slug: null, flag: null };
        const refId = ref._id || ref.id || ref;
        return {
          _id: safeIdToString(refId),
          name: ref.name || null,
          slug: ref.slug || null,
          flag: ref.flag || null,
        };
      };

      const total = all.length;
      const start = (Math.max(1, page) - 1) * limit;
      const pageItems = all.slice(start, start + limit);
      const serializedTours = serializeBatch(pageItems)
        .filter((tour) => tour && (tour._id || tour.id))
        .map((tour) => {
          const tourId = tour._id || tour.id;
          return {
            ...tour,
            _id: safeIdToString(tourId),
            countryId: safeSerializeRef(tour.countryId),
            regionId: tour.regionId
              ? {
                  _id: safeIdToString(tour.regionId._id || tour.regionId.id || tour.regionId),
                  name: tour.regionId.name || null,
                  slug: tour.regionId.slug || null,
                }
              : null,
          };
        })
        .filter((tour) => tour && tour._id);

      const pages = Math.max(1, Math.ceil(total / limit));
      return {
        tours: serializedTours,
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
    `tours-by-style-${styleSlug}-${difficulty}-${country}-${page}-${limit}`,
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
        apiGet('/tours', { page: 1, limit: 100 }),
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
        const trekCount = treks.filter(
          (t) => hasTravelStyle(t, style.slug) && t.visible !== false
        ).length;
        const tourCount = tours.filter(
          (t) =>
            hasTravelStyle(t, style.slug) &&
            t.visible !== false &&
            t.settings?.visible !== false
        ).length;

        return {
          ...style,
          _id: style._id || style.id,
          category: style.category || style.content?.category || 'Other',
          description:
            style.description ||
            style.content?.description ||
            style.tagline ||
            style.content?.tagline ||
            `Explore ${style.name}`,
          trekCount,
          tourCount,
          totalCount: trekCount + tourCount,
          featured: style.settings?.featured || style.featured || false,
          heroImage: style.hero?.image?.url || null,
          heroImageAlt: style.hero?.image?.alt || style.name || 'Travel Style',
        };
      });

      return serializeBatch(relatedStyles);
    },
    `related-styles-${currentSlug}-${category}-${limit}`,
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

