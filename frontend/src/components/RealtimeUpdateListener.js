"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSWRConfig } from 'swr';

/**
 * Real-time Update Listener Component
 * Listens for content updates and automatically refreshes the page
 * Should be added to layout or pages that need real-time updates
 */
export default function RealtimeUpdateListener() {
  const router = useRouter();
  const { mutate } = useSWRConfig ? useSWRConfig() : { mutate: () => {} };

  useEffect(() => {
    // Only run in browser
    if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
      return;
    }

    // Listen for real-time updates
    const channel = new BroadcastChannel('realtime-updates');

    const handleMessage = async (event) => {
      if (event.data.type === 'content-updated') {
        const { contentType, data } = event.data;

        console.log('🔄 Real-time update received:', contentType, data);

        // Invalidate relevant SWR caches
        const cacheKeys = getCacheKeysForContentType(contentType, data);
        
        // Mutate all relevant cache keys
        for (const key of cacheKeys) {
          await mutate(key, undefined, { revalidate: true });
        }

        // Refresh the router to update the page
        router.refresh();
      }
    };

    channel.addEventListener('message', handleMessage);

    return () => {
      channel.removeEventListener('message', handleMessage);
      channel.close();
    };
  }, [router, mutate]);

  return null; // This component doesn't render anything
}

/**
 * Get SWR cache keys that should be invalidated for a content type
 */
function getCacheKeysForContentType(type, data) {
  const keys = [];

  switch (type) {
    case 'country':
      if (data.countrySlug) {
        keys.push(`/api/countries/${data.countrySlug}`);
        keys.push(`/api/countries`);
        keys.push(`/api/regions?country=${data.countrySlug}`);
        keys.push(`/api/treks?country=${data.countrySlug}`);
      }
      keys.push('/api/countries');
      keys.push('/api/menu');
      keys.push('/api/menu/destinations');
      break;

    case 'region':
      if (data.countrySlug && data.regionSlug) {
        keys.push(`/api/regions/${data.regionSlug}`);
        keys.push(`/api/regions?country=${data.countrySlug}`);
        keys.push(`/api/treks?country=${data.countrySlug}&region=${data.regionSlug}`);
      }
      if (data.countrySlug) {
        keys.push(`/api/countries/${data.countrySlug}`);
      }
      keys.push('/api/regions');
      keys.push('/api/menu');
      break;

    case 'trek':
      if (data.countrySlug && data.regionSlug && data.trekSlug) {
        keys.push(`/api/treks/${data.trekSlug}`);
        keys.push(`/api/treks?country=${data.countrySlug}&region=${data.regionSlug}`);
      }
      if (data.countrySlug && data.regionSlug) {
        keys.push(`/api/regions/${data.regionSlug}`);
      }
      if (data.countrySlug) {
        keys.push(`/api/countries/${data.countrySlug}`);
      }
      keys.push('/api/treks');
      keys.push('/api/menu');
      break;

    case 'tour':
      if (data.slug) {
        keys.push(`/api/tours/${data.slug}`);
      }
      keys.push('/api/tours');
      break;

    case 'travel-style':
      if (data.styleSlug) {
        keys.push(`/api/travel-styles/${data.styleSlug}`);
      }
      keys.push('/api/travel-styles');
      break;
  }

  return keys;
}

