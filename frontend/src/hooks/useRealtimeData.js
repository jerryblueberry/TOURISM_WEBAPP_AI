"use client";

import { useEffect, useCallback, useRef } from 'react';
import useSWR from 'swr';
import { useRouter } from 'next/navigation';

/**
 * Real-time Data Hook with Optimized Updates
 * Automatically refreshes data when changes are detected
 * 
 * Features:
 * - SWR for automatic revalidation
 * - BroadcastChannel for cross-tab updates
 * - Optimized polling for admin pages
 * - Automatic cache invalidation
 */
export function useRealtimeData(key, fetcher, options = {}) {
  const router = useRouter();
  const {
    refreshInterval = null,
    revalidateOnFocus = true,
    revalidateOnReconnect = true,
    enableBroadcast = true,
    enablePolling = false,
    pollingInterval = 5000,
    ...swrOptions
  } = options;

  // BroadcastChannel for cross-tab communication
  const broadcastChannelRef = useRef(null);

  // Setup BroadcastChannel for real-time updates
  useEffect(() => {
    if (!enableBroadcast || typeof BroadcastChannel === 'undefined') return;

    const channel = new BroadcastChannel(`realtime-${key}`);
    broadcastChannelRef.current = channel;

    const handleMessage = (event) => {
      if (event.data.type === 'invalidate' && event.data.key === key) {
        // Invalidate cache and refetch
        mutate();
      } else if (event.data.type === 'refresh') {
        // Force refresh
        mutate(undefined, { revalidate: true });
      }
    };

    channel.addEventListener('message', handleMessage);

    return () => {
      channel.removeEventListener('message', handleMessage);
      channel.close();
    };
  }, [key, enableBroadcast]);

  // SWR configuration with optimized settings
  const { data, error, isLoading, mutate } = useSWR(
    key,
    fetcher,
    {
      revalidateOnFocus,
      revalidateOnReconnect,
      refreshInterval: enablePolling ? pollingInterval : refreshInterval,
      dedupingInterval: 2000, // Prevent duplicate requests within 2 seconds
      focusThrottleInterval: 5000, // Throttle focus revalidation
      errorRetryCount: 3,
      errorRetryInterval: 1000,
      ...swrOptions
    }
  );

  // Manual refresh function
  const refresh = useCallback(async () => {
    await mutate(undefined, { revalidate: true });
  }, [mutate]);

  // Invalidate and refetch
  const invalidate = useCallback(async () => {
    await mutate(undefined, { revalidate: true });
    
    // Broadcast invalidation to other tabs
    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.postMessage({
        type: 'invalidate',
        key
      });
    }
  }, [mutate, key]);

  // Optimistic update
  const optimisticUpdate = useCallback(async (newData, shouldRevalidate = true) => {
    await mutate(newData, shouldRevalidate);
  }, [mutate]);

  return {
    data,
    error,
    isLoading,
    mutate,
    refresh,
    invalidate,
    optimisticUpdate
  };
}

/**
 * Broadcast cache invalidation to all tabs
 */
export function broadcastInvalidation(key) {
  if (typeof BroadcastChannel === 'undefined') return;
  
  const channel = new BroadcastChannel(`realtime-${key}`);
  channel.postMessage({
    type: 'invalidate',
    key,
    timestamp: Date.now()
  });
  channel.close();
}

/**
 * Broadcast refresh to all tabs
 */
export function broadcastRefresh(key) {
  if (typeof BroadcastChannel === 'undefined') return;
  
  const channel = new BroadcastChannel(`realtime-${key}`);
  channel.postMessage({
    type: 'refresh',
    key,
    timestamp: Date.now()
  });
  channel.close();
}

