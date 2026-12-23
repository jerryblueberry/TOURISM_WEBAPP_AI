/**
 * Comprehensive Revalidation Helper
 * Handles on-demand revalidation for ISR pages and API routes
 * Works both server-side (in API routes) and client-side (in admin pages)
 * 
 * Enhanced with real-time updates for instant client-side refresh
 */

/**
 * Revalidate pages and API routes after admin updates
 * This function can be called from API routes (server-side) or admin pages (client-side)
 * 
 * @param {Object} options - Revalidation options
 * @param {string} options.type - Type of content updated: 'country', 'region', 'trek', 'tour', 'travel-style', 'travel-info', 'menu'
 * @param {Object} options.data - Data about what was updated (e.g., { countrySlug, regionSlug, trekSlug })
 * @param {boolean} options.includeHomepage - Whether to revalidate homepage (default: true)
 * @param {boolean} options.includeMenu - Whether to revalidate menu (default: true)
 * @returns {Promise<boolean>} Success status
 */
export async function revalidateContent({ 
  type, 
  data = {}, 
  includeHomepage = true, 
  includeMenu = true 
}) {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 
                   (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000');
    
    const pathsToRevalidate = [];
    const tagsToRevalidate = [];

    // Revalidate based on content type
    switch (type) {
      case 'country':
        if (data.countrySlug) {
          // Revalidate country page
          pathsToRevalidate.push(`/${data.countrySlug}`);
          // Revalidate country regions page
          pathsToRevalidate.push(`/${data.countrySlug}/regions`);
          // Revalidate country treks page
          pathsToRevalidate.push(`/${data.countrySlug}/treks`);
          tagsToRevalidate.push(`country-${data.countrySlug}`);
        }
        tagsToRevalidate.push('countries');
        break;

      case 'region':
        if (data.countrySlug && data.regionSlug) {
          // Revalidate region page
          pathsToRevalidate.push(`/${data.countrySlug}/${data.regionSlug}`);
          tagsToRevalidate.push(`region-${data.countrySlug}-${data.regionSlug}`);
        }
        if (data.countrySlug) {
          // Revalidate country page (regions list)
          pathsToRevalidate.push(`/${data.countrySlug}`);
          tagsToRevalidate.push(`country-${data.countrySlug}`);
        }
        tagsToRevalidate.push('regions');
        break;

      case 'trek':
        if (data.countrySlug && data.regionSlug && data.trekSlug) {
          // Revalidate trek page
          pathsToRevalidate.push(`/${data.countrySlug}/${data.regionSlug}/${data.trekSlug}`);
          tagsToRevalidate.push(`trek-${data.countrySlug}-${data.regionSlug}-${data.trekSlug}`);
        }
        if (data.countrySlug && data.regionSlug) {
          // Revalidate region page (treks list)
          pathsToRevalidate.push(`/${data.countrySlug}/${data.regionSlug}`);
          tagsToRevalidate.push(`region-${data.countrySlug}-${data.regionSlug}`);
        }
        if (data.countrySlug) {
          // Revalidate country page (treks list)
          pathsToRevalidate.push(`/${data.countrySlug}`);
          tagsToRevalidate.push(`country-${data.countrySlug}`);
        }
        tagsToRevalidate.push('treks');
        break;

      case 'tour':
        // Tours might appear on multiple pages
        if (data.countrySlug) {
          pathsToRevalidate.push(`/${data.countrySlug}`);
        }
        tagsToRevalidate.push('tours');
        break;

      case 'travel-style':
        // Travel styles appear on homepage and style pages
        if (data.styleSlug) {
          pathsToRevalidate.push(`/styles/${data.styleSlug}`);
        }
        pathsToRevalidate.push('/travel-styles');
        tagsToRevalidate.push('travel-styles');
        break;

      case 'travel-info':
        if (data.slug) {
          pathsToRevalidate.push(`/travel-info/${data.slug}`);
        }
        pathsToRevalidate.push('/travel-info');
        tagsToRevalidate.push('travel-info');
        break;

      case 'menu':
        // Menu changes affect homepage and all pages
        pathsToRevalidate.push('/');
        tagsToRevalidate.push('menu');
        break;
    }

    // Always revalidate menu API routes if menu-related
    if (includeMenu || type === 'menu' || type === 'country' || type === 'region') {
      pathsToRevalidate.push('/api/menu');
      pathsToRevalidate.push('/api/menu/destinations');
      pathsToRevalidate.push('/api/menu/dropdown/styles');
      pathsToRevalidate.push('/api/menu/dropdown/company');
    }

    // Revalidate homepage if needed
    if (includeHomepage) {
      pathsToRevalidate.push('/');
    }

    // Revalidate all paths and tags
    const revalidationPromises = [];

    // Revalidate paths
    for (const path of pathsToRevalidate) {
      revalidationPromises.push(
        fetch(`${baseUrl}/api/revalidate?path=${encodeURIComponent(path)}`, {
          method: 'POST',
        }).catch((error) => {
          console.warn(`Failed to revalidate path ${path}:`, error);
        })
      );
    }

    // Revalidate tags
    for (const tag of tagsToRevalidate) {
      revalidationPromises.push(
        fetch(`${baseUrl}/api/revalidate?tag=${encodeURIComponent(tag)}`, {
          method: 'POST',
        }).catch((error) => {
          console.warn(`Failed to revalidate tag ${tag}:`, error);
        })
      );
    }

    await Promise.all(revalidationPromises);

    console.log(`✅ Revalidated ${type}:`, {
      paths: pathsToRevalidate.length,
      tags: tagsToRevalidate.length,
    });

    return true;
  } catch (error) {
    console.error('Error revalidating content:', error);
    return false;
  }
}

/**
 * Server-side revalidation helper (for use in API routes)
 * Uses Next.js revalidatePath and revalidateTag directly
 */
export async function revalidateContentServerSide({ 
  type, 
  data = {}, 
  includeHomepage = true, 
  includeMenu = true 
}) {
  try {
    // Dynamic import to avoid issues in client-side code
    const { revalidatePath, revalidateTag } = await import('next/cache');

    const pathsToRevalidate = [];
    const tagsToRevalidate = [];

    // Revalidate based on content type (same logic as client-side)
    switch (type) {
      case 'country':
        if (data.countrySlug) {
          pathsToRevalidate.push(`/${data.countrySlug}`);
          pathsToRevalidate.push(`/${data.countrySlug}/regions`);
          pathsToRevalidate.push(`/${data.countrySlug}/treks`);
          tagsToRevalidate.push(`country-${data.countrySlug}`);
        }
        tagsToRevalidate.push('countries');
        break;

      case 'region':
        if (data.countrySlug && data.regionSlug) {
          pathsToRevalidate.push(`/${data.countrySlug}/${data.regionSlug}`);
          tagsToRevalidate.push(`region-${data.countrySlug}-${data.regionSlug}`);
        }
        if (data.countrySlug) {
          pathsToRevalidate.push(`/${data.countrySlug}`);
          tagsToRevalidate.push(`country-${data.countrySlug}`);
        }
        tagsToRevalidate.push('regions');
        break;

      case 'trek':
        if (data.countrySlug && data.regionSlug && data.trekSlug) {
          pathsToRevalidate.push(`/${data.countrySlug}/${data.regionSlug}/${data.trekSlug}`);
          tagsToRevalidate.push(`trek-${data.countrySlug}-${data.regionSlug}-${data.trekSlug}`);
        }
        if (data.countrySlug && data.regionSlug) {
          pathsToRevalidate.push(`/${data.countrySlug}/${data.regionSlug}`);
          tagsToRevalidate.push(`region-${data.countrySlug}-${data.regionSlug}`);
        }
        if (data.countrySlug) {
          pathsToRevalidate.push(`/${data.countrySlug}`);
          tagsToRevalidate.push(`country-${data.countrySlug}`);
        }
        // Invalidate style pages that might show this trek
        if (data.travelStyles && Array.isArray(data.travelStyles)) {
          data.travelStyles.forEach(styleSlug => {
            pathsToRevalidate.push(`/styles/${styleSlug}`);
            tagsToRevalidate.push(`travel-style-${styleSlug}`);
          });
        }
        tagsToRevalidate.push('treks');
        break;

      case 'tour':
        if (data.countrySlug) {
          pathsToRevalidate.push(`/${data.countrySlug}`);
        }
        // Invalidate style pages that might show this tour
        if (data.travelStyles && Array.isArray(data.travelStyles)) {
          data.travelStyles.forEach(styleSlug => {
            pathsToRevalidate.push(`/styles/${styleSlug}`);
            tagsToRevalidate.push(`travel-style-${styleSlug}`);
          });
        }
        tagsToRevalidate.push('tours');
        break;

      case 'travel-style':
        if (data.styleSlug) {
          pathsToRevalidate.push(`/styles/${data.styleSlug}`);
          // Invalidate specific style cache tag
          tagsToRevalidate.push(`travel-style-${data.styleSlug}`);
          // Invalidate related styles cache for this style (You Might Also Like section)
          tagsToRevalidate.push(`related-styles-${data.styleSlug}`);
        }
        pathsToRevalidate.push('/travel-styles');
        // Invalidate all travel styles (this will invalidate all related styles caches since they use this tag)
        tagsToRevalidate.push('travel-styles');
        // Also invalidate treks/tours that use this style
        tagsToRevalidate.push('treks');
        tagsToRevalidate.push('tours');
        break;

      case 'travel-info':
        if (data.slug) {
          pathsToRevalidate.push(`/travel-info/${data.slug}`);
        }
        pathsToRevalidate.push('/travel-info');
        tagsToRevalidate.push('travel-info');
        break;

      case 'menu':
        pathsToRevalidate.push('/');
        tagsToRevalidate.push('menu');
        break;
    }

    // Always revalidate menu API routes if menu-related
    if (includeMenu || type === 'menu' || type === 'country' || type === 'region') {
      pathsToRevalidate.push('/api/menu');
      pathsToRevalidate.push('/api/menu/destinations');
      pathsToRevalidate.push('/api/menu/dropdown/styles');
      pathsToRevalidate.push('/api/menu/dropdown/company');
    }

    // Revalidate homepage if needed
    if (includeHomepage) {
      pathsToRevalidate.push('/');
    }

    // Revalidate all paths
    for (const path of pathsToRevalidate) {
      revalidatePath(path);
    }

    // Revalidate all tags
    for (const tag of tagsToRevalidate) {
      revalidateTag(tag);
    }

    console.log(`✅ Server-side revalidated ${type}:`, {
      paths: pathsToRevalidate.length,
      tags: tagsToRevalidate.length,
    });

    // Trigger real-time update notification (non-blocking)
    try {
      const { triggerRealtimeUpdate } = await import('./realtimeHelper');
      await triggerRealtimeUpdate({ type, data });
    } catch (error) {
      // Silent fail - real-time updates are best effort
      console.warn('Real-time update failed (non-blocking):', error);
    }

    return true;
  } catch (error) {
    console.error('Error revalidating content server-side:', error);
    return false;
  }
}

/**
 * Extract slugs from updated entity for revalidation
 * Helper function to get slugs from database entities
 * Handles both populated and non-populated fields
 */
export function extractSlugsForRevalidation(entity, entityType) {
  if (!entity) return {};

  const data = {};

  if (entityType === 'country') {
    data.countrySlug = entity.slug || entity.country;
  } else if (entityType === 'region') {
    // Handle country slug - could be string slug or populated object
    if (typeof entity.country === 'string') {
      data.countrySlug = entity.country;
    } else if (entity.countryId) {
      // Could be populated object or just ID
      if (typeof entity.countryId === 'object' && entity.countryId.slug) {
        data.countrySlug = entity.countryId.slug;
      } else if (typeof entity.countryId === 'string') {
        // If it's just an ID string, we'd need to fetch it, but for now skip
        // The revalidation will still work for the region path
      }
    }
    data.regionSlug = entity.slug || entity.region;
  } else if (entityType === 'trek') {
    // Include trekId for admin edit pages to match updates
    if (entity._id) {
      data.trekId = entity._id.toString();
    } else if (entity.id) {
      data.trekId = entity.id.toString();
    }
    // Handle country slug
    if (typeof entity.country === 'string') {
      data.countrySlug = entity.country;
    } else if (entity.countryId) {
      if (typeof entity.countryId === 'object' && entity.countryId.slug) {
        data.countrySlug = entity.countryId.slug;
      }
    }
    // Handle region slug
    if (typeof entity.region === 'string') {
      data.regionSlug = entity.region;
    } else if (entity.regionId) {
      if (typeof entity.regionId === 'object' && entity.regionId.slug) {
        data.regionSlug = entity.regionId.slug;
      }
    }
    data.trekSlug = entity.slug || entity.title;
    // Extract travel styles for cache invalidation
    if (entity.travelStyles && Array.isArray(entity.travelStyles)) {
      data.travelStyles = entity.travelStyles;
    }
  } else if (entityType === 'travel-style') {
    data.styleSlug = entity.slug || entity.style;
  } else if (entityType === 'travel-info') {
    data.slug = entity.slug;
  } else if (entityType === 'tour') {
    // Tours might have country/region references
    if (typeof entity.country === 'string') {
      data.countrySlug = entity.country;
    } else if (entity.countryId) {
      if (typeof entity.countryId === 'object' && entity.countryId.slug) {
        data.countrySlug = entity.countryId.slug;
      }
    }
    // Extract travel styles for cache invalidation
    if (entity.travelStyles && Array.isArray(entity.travelStyles)) {
      data.travelStyles = entity.travelStyles;
    }
  }

  return data;
}

