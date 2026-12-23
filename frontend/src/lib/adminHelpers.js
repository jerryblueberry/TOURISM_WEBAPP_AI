/**
 * Admin Helper Functions
 * Utilities for admin pages to handle cache invalidation and data refresh
 */

/**
 * Revalidate content after admin updates (client-side helper)
 * This is a wrapper around the revalidationHelper for use in admin pages
 * 
 * @param {Object} options - Revalidation options
 * @param {string} options.type - Type of content: 'country', 'region', 'trek', 'tour', 'travel-style', 'travel-info', 'menu'
 * @param {Object} options.data - Data about what was updated (e.g., { countrySlug, regionSlug, trekSlug })
 * @param {boolean} options.includeHomepage - Whether to revalidate homepage (default: true)
 * @param {boolean} options.includeMenu - Whether to revalidate menu (default: true)
 */
export async function revalidateContent(options) {
  try {
    const { revalidateContent: revalidate } = await import('@/lib/revalidationHelper');
    return await revalidate(options);
  } catch (error) {
    console.error('Error revalidating content:', error);
    return false;
  }
}

/**
 * Revalidate menu cache and homepage after admin updates
 * Call this after successful create/update/delete operations
 * @deprecated Use revalidateContent instead for more comprehensive revalidation
 */
export async function revalidateMenuCache(types = ['destinations', 'styles'], includeHomepage = true) {
  try {
    return await revalidateContent({
      type: 'menu',
      data: {},
      includeHomepage,
      includeMenu: true
    });
  } catch (error) {
    console.error('Error revalidating cache:', error);
    return false;
  }
}

/**
 * Fetch menu data with cache bypass for admin
 * Use this in admin pages to get fresh data immediately
 */
export async function fetchMenuDataAdmin(type = 'destinations') {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || window.location.origin;
  const url = type === 'destinations'
    ? `${baseUrl}/api/menu/destinations?nocache=true`
    : `${baseUrl}/api/menu/dropdown/${type}?nocache=true`;
  
  const response = await fetch(url, {
    headers: {
      'x-admin-request': 'true',
    },
    cache: 'no-store',
  });
  
  if (!response.ok) {
    throw new Error(`Failed to fetch ${type} data`);
  }
  
  return response.json();
}

/**
 * Clear client-side cache (localStorage)
 * Call this after updates to ensure admin sees fresh data
 */
export function clearClientMenuCache() {
  try {
    localStorage.removeItem('navbar_dropdown_cache');
    return true;
  } catch (error) {
    console.error('Error clearing client cache:', error);
    return false;
  }
}

