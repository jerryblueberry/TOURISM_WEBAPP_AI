'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AdminPageSkeleton, ErrorState } from '@/components/admin/ui';

/**
 * Old address for editing a style by its slug (still linked from the Menu pages and old bookmarks).
 * Styles are now edited in the Styles section, so this just forwards there.
 */
export default function ManageStyleRedirect() {
  const { style } = useParams();
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/travel-styles/${encodeURIComponent(style)}?admin=true`, { credentials: 'include' })
      .then(async (res) => {
        if (cancelled) return;
        const body = await res.json().catch(() => ({}));
        const id = body?.data?.id || body?.item?.id;
        if (res.ok && id) router.replace(`/admin/styles/${id}/edit`);
        else if (res.status === 404) router.replace(`/admin/styles/new?template=${encodeURIComponent(style)}`);
        else setFailed(true);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [style, router]);

  if (failed) return <ErrorState message="We couldn't open this style." onRetry={() => window.location.reload()} />;
  return <AdminPageSkeleton />;
}
