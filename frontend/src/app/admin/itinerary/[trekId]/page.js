'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

/** Legacy URL → nested trek workspace itinerary */
export default function LegacyItineraryRedirect() {
  const { trekId } = useParams();
  const router = useRouter();
  useEffect(() => {
    if (trekId) router.replace(`/admin/treks/${trekId}/itinerary`);
  }, [trekId, router]);
  return (
    <p className="p-6 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
      Opening itinerary…
    </p>
  );
}
