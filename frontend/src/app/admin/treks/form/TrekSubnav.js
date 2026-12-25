'use client';

import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { TrekWorkspaceNav } from '@/components/admin/TrekWorkspace';

/**
 * Core details / Itinerary / More details switcher shown under the header of every trek form.
 * `active` says which page it is on; the Itinerary tab shows how many days the trek has.
 */
export default function TrekSubnav({ entityId, formData, active, dirty }) {
  const dayCount =
    active === 'itinerary'
      ? Array.isArray(formData?.days)
        ? formData.days.length
        : undefined
      : formData?.itineraryDayCount ?? formData?._count?.itineraryDays ?? (Array.isArray(formData?.itineraryDays) ? formData.itineraryDays.length : undefined);
  return <TrekWorkspaceNav trekId={entityId} active={active} dayCount={dayCount} dirty={dirty} />;
}

/** "View on website" button for forms that know the trek's public path (`formData.publicPath`). */
export function viewPublicPage(formData) {
  if (!formData?.publicPath) return null;
  return (
    <Link href={formData.publicPath} target="_blank" rel="noreferrer" className="admin-btn admin-btn-ghost">
      <ExternalLink className="h-4 w-4" aria-hidden /> View
    </Link>
  );
}

/** Public cache entries to refresh after the trek is saved from the Itinerary / More details forms. */
export function revalidateTrek(formData) {
  return { tags: ['treks'], paths: ['/treks', ...(formData?.publicPath ? [formData.publicPath] : [])] };
}
