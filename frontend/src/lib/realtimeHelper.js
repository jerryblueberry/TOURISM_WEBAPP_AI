/**
 * Real-time Update Helper
 * Handles real-time cache invalidation and client-side updates
 * Works alongside server-side revalidation for instant updates
 */

/**
 * Trigger real-time update for specific content type
 * This broadcasts to all client-side caches and triggers refresh
 */
export async function triggerRealtimeUpdate({ type, data = {} }) {
  try {
    // Broadcast to all tabs via BroadcastChannel
    if (typeof window !== 'undefined') {
      const channel = new BroadcastChannel('realtime-updates');
      
      channel.postMessage({
        type: 'content-updated',
        contentType: type,
        data,
        timestamp: Date.now()
      });
      
      channel.close();
    }

    // Trigger Next.js router refresh for current page if needed
    if (typeof window !== 'undefined' && window.next?.router) {
      const pathsToRefresh = getPathsForContentType(type, data);
      
      pathsToRefresh.forEach(path => {
        // Use Next.js router to refresh the page
        window.next.router.refresh();
      });
    }

    return true;
  } catch (error) {
    console.error('Error triggering real-time update:', error);
    return false;
  }
}

/**
 * Get paths that should be refreshed for a content type
 */
function getPathsForContentType(type, data) {
  const paths = [];

  switch (type) {
    case 'country':
      if (data.countrySlug) {
        paths.push(`/${data.countrySlug}`);
        paths.push(`/${data.countrySlug}/regions`);
        paths.push(`/${data.countrySlug}/treks`);
      }
      paths.push('/');
      break;

    case 'region':
      if (data.countrySlug && data.regionSlug) {
        paths.push(`/${data.countrySlug}/${data.regionSlug}`);
      }
      if (data.countrySlug) {
        paths.push(`/${data.countrySlug}`);
      }
      paths.push('/regions');
      break;

    case 'trek':
      if (data.countrySlug && data.regionSlug && data.trekSlug) {
        paths.push(`/${data.countrySlug}/${data.regionSlug}/${data.trekSlug}`);
      }
      if (data.countrySlug && data.regionSlug) {
        paths.push(`/${data.countrySlug}/${data.regionSlug}`);
      }
      if (data.countrySlug) {
        paths.push(`/${data.countrySlug}`);
        paths.push(`/${data.countrySlug}/treks`);
      }
      paths.push('/treks');
      break;

    case 'tour':
      if (data.slug) {
        paths.push(`/tours/${data.slug}`);
      }
      paths.push('/tours');
      break;

    case 'travel-style':
      if (data.styleSlug) {
        paths.push(`/styles/${data.styleSlug}`);
      }
      paths.push('/travel-styles');
      paths.push('/');
      break;
  }

  return paths;
}

/**
 * Enhanced revalidation that includes real-time updates
 */
export async function revalidateWithRealtime({ type, data = {}, includeHomepage = true }) {
  const { revalidateContentServerSide } = await import('./revalidationHelper');
  
  // Server-side revalidation
  await revalidateContentServerSide({
    type,
    data,
    includeHomepage
  });

  // Client-side real-time update (if in browser)
  if (typeof window !== 'undefined') {
    await triggerRealtimeUpdate({ type, data });
  }

  return true;
}

