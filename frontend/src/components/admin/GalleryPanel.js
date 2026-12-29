'use client';

import dynamic from 'next/dynamic';
import { ErrorState } from '@/components/admin/ui';

const loading = () => (
  <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
    Loading gallery…
  </p>
);
const PhotoManager = dynamic(() => import('@/components/admin/PhotoManager'), { ssr: false, loading });

/**
 * Gallery tab of an entity form: the photo manager with its loading and error states, then the display settings
 * passed as children. `gallery` comes from `useEntityGallery`; without `entityId` (adding) there is nothing to load.
 */
export default function GalleryPanel({ gallery, entityId, folder, max = 40, onImages, onBusyChange, children }) {
  if (entityId && gallery.failed) {
    return <ErrorState message="The photos could not be loaded." onRetry={() => gallery.load(entityId)} />;
  }
  if (entityId && !gallery.ready) return loading();
  return (
    <>
      <PhotoManager
        value={gallery.images}
        onChange={(images) => {
          gallery.setImages(images);
          onImages?.(images);
        }}
        max={max}
        folder={folder}
        onBusyChange={onBusyChange}
      />
      {children}
    </>
  );
}
