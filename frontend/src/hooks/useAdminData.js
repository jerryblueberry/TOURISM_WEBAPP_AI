'use client';

import useSWR from 'swr';

const fetcher = async (url) => {
  const res = await fetch(url, { credentials: 'include' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || data.message || 'Failed to load');
    err.status = res.status;
    throw err;
  }
  return data;
};

/**
 * Cached admin GET. Revisiting a page shows the last data instantly (stale-while-revalidate)
 * and refreshes in the background, so lists never flash a spinner twice.
 *
 *   const { data, isLoading, isValidating, error, refresh } = useAdminData('/api/inquiries');
 *   // isLoading -> first load only (show skeleton)   isValidating -> background refresh
 */
export default function useAdminData(url, options = {}) {
  const { data, error, isLoading, isValidating, mutate } = useSWR(url, fetcher, {
    revalidateOnFocus: false,
    dedupingInterval: 5000,
    keepPreviousData: true, // filter/query changes keep old rows visible instead of blanking
    ...options,
  });
  return { data, error, isLoading, isValidating, refresh: () => mutate(), mutate };
}
