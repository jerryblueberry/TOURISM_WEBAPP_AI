'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import MediaDisplaySettings, { PhotoDisplaySettings } from '@/components/admin/MediaDisplaySettings';

const small = { fontSize: 'var(--admin-text-sm)' };

export const ROUTE_MAP_FIELD = {
  path: 'itineraryImages',
  label: 'Route map images',
  type: 'images',
  max: 10,
  folder: 'treks',
  folderBy: 'slug',
  folderSuffix: 'itinerary',
  addLabel: 'Add route map images',
  contain: true,
  captions: true,
};

/** Below the photos on the Gallery tab: how they look on the page, then the route maps. */
export default function TrekGallerySettings({ data, onChange, gallery, entityId, ImageField, dirty }) {
  const [mapsOpen, setMapsOpen] = useState(!entityId);
  const mapsId = useId();
  const maps = data.itineraryImages || [];
  return (
    <>
      <PhotoDisplaySettings data={data} onChange={onChange} gallery={gallery} />

      <div className="mt-8 border-t border-[color:var(--admin-border)] pt-2">
        <button
          type="button"
          aria-expanded={mapsOpen}
          aria-controls={mapsId}
          onClick={() => setMapsOpen((open) => !open)}
          className="flex min-h-14 w-full items-center justify-between gap-4 rounded-[var(--admin-radius)] text-left"
        >
          <span>
            <span className="block font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-md)' }}>How the route maps look</span>
            <span className="block text-[color:var(--admin-fg-secondary)]" style={small}>
              {maps.length ? `${maps.length} route map ${maps.length === 1 ? 'image' : 'images'}` : 'No route maps yet'}
            </span>
          </span>
          <ChevronDown className={`h-5 w-5 shrink-0 text-[color:var(--admin-fg-muted)] transition-transform ${mapsOpen ? 'rotate-180' : ''}`} aria-hidden />
        </button>
        {mapsOpen && (
          <div id={mapsId} className="space-y-5 pt-3">
            {entityId ? (
              <p className="text-[color:var(--admin-fg-secondary)]" style={small}>
                Add or reorder the images under{' '}
                <Link
                  href={`/admin/treks/${entityId}/itinerary?tab=map`}
                  className="font-semibold text-[color:var(--admin-accent)] underline underline-offset-4"
                  onClick={(event) => {
                    if (dirty && !window.confirm('You have unsaved changes. Leave without saving?')) event.preventDefault();
                  }}
                >
                  Itinerary → Route map
                </Link>
                .
              </p>
            ) : (
              ImageField && <ImageField field={ROUTE_MAP_FIELD} data={data} lang="en" errors={{}} onChange={onChange} />
            )}
            <MediaDisplaySettings kind="routeMaps" data={data} onChange={onChange} images={maps} />
          </div>
        )}
      </div>
    </>
  );
}

/** Route map tab of the itinerary editor. */
export function ItineraryMapSettings({ data, lang, onChange }) {
  if (lang === 'fr') return null;
  return (
    <div className="border-t border-[color:var(--admin-border)] pt-6">
      <MediaDisplaySettings kind="routeMaps" title="How the route maps look" data={data} onChange={onChange} images={data.itineraryImages || []} />
    </div>
  );
}
