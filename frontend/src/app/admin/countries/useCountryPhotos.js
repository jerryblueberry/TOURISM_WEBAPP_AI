'use client';

import { useCallback, useState } from 'react';
import useEntityGallery from '@/hooks/useEntityGallery';
import { changedTrekMedia, storedTrekMedia } from '@/lib/trekMediaForm';
import { setAt } from '@/components/admin/schemaForm/paths';

/** Gallery photos and how they look, for the Add and Edit country forms. */
export default function useCountryPhotos() {
  const gallery = useEntityGallery('country');
  const [uploading, setUploading] = useState(false);
  const [display, setDisplay] = useState({ mediaDisplay: {}, savedMediaDisplay: {} });

  const mediaDisplay = changedTrekMedia(display, ['photos']);
  const displayChanged = Boolean(mediaDisplay.photos);

  return {
    gallery,
    uploading,
    setUploading,
    display,
    changeDisplay: useCallback((path, value) => setDisplay((prev) => setAt(prev, path, value)), []),
    loadDisplay: useCallback((country) => {
      const stored = storedTrekMedia(country);
      setDisplay({ mediaDisplay: stored, savedMediaDisplay: stored });
    }, []),
    dirty: gallery.dirty || displayChanged,
    /** What the country record itself stores about its photos; the photos are saved by `gallery.save`. */
    payload: {
      ...(gallery.dirty ? { gallery: gallery.images.map((image) => image.url).filter(Boolean) } : {}),
      ...(displayChanged ? { mediaDisplay } : {}),
    },
  };
}
