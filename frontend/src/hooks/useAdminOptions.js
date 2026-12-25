'use client';

import { useMemo } from 'react';
import useAdminData from '@/hooks/useAdminData';

const asOptions = (res, label) =>
  (res?.items || res?.data || []).map((item) => ({
    value: item.id || item._id,
    label: item[label] || item.name || item.title,
    slug: item.slug,
  }));

/**
 * Cached picker list for admin forms. Revisiting add/edit reuses the last options
 * instead of fetching countries, regions, and styles again.
 * Pass `null` to skip the request until a parent field is chosen.
 */
export default function useAdminOptions(url, label = 'name') {
  // Picker lists must not keep the previous country's regions while the next list loads.
  const { data, isLoading } = useAdminData(url, { keepPreviousData: false });
  const options = useMemo(
    () => (url ? asOptions(data, label).sort((a, b) => String(a.label).localeCompare(String(b.label))) : []),
    [data, label, url]
  );
  return { options, loading: Boolean(url) && isLoading && !data };
}
