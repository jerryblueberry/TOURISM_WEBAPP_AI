'use client';

import { useCallback, useState } from 'react';
import { csrfHeadersAsync } from '@/lib/csrf';

/** Turn an API error response into one readable sentence. */
export function describeApiError(result, fallback = 'Something went wrong') {
  if (!result) return fallback;
  const fields = result.details?.fields;
  if (fields && typeof fields === 'object') {
    const msgs = [...new Set(Object.values(fields))];
    if (msgs.length) return msgs.join('. ');
  }
  return result.error || result.message || fallback;
}

const toImage = (img) => ({
  url: img.url,
  publicId: img.publicId,
  alt: img.alt || '',
  caption: img.caption || '',
  width: img.width || 0,
  height: img.height || 0,
  format: img.format || '',
  bytes: img.bytes || 0,
  folder: img.folder || '',
  isPrimary: img.isPrimary || false,
  order: img.order || 0,
  uploadedAt: img.uploadedAt || new Date(),
});

/**
 * Photo gallery of one entity (region, country, …) that is edited inside a bigger form and only
 * written to the API when the form is saved.
 */
export default function useEntityGallery(entityType) {
  const [images, setImages] = useState([]);
  const [existing, setExisting] = useState(null);
  const [ready, setReady] = useState(false);

  const load = useCallback(
    async (entityId) => {
      try {
        const res = await fetch(`/api/gallery?entityType=${entityType}&entityId=${entityId}&admin=true`, {
          credentials: 'include',
        });
        const result = await res.json();
        const gallery = result.success && result.data?.length ? result.data[0] : null;
        setExisting(gallery);
        setImages((gallery?.images || []).filter((i) => i.url).map(toImage));
      } catch {
        setExisting(null);
        setImages([]);
      } finally {
        setReady(true);
      }
    },
    [entityType]
  );

  /** Persist the current images. Returns `{ ok, error? }`; a no-op when there is nothing to save. */
  const save = useCallback(
    async (entityId, name) => {
      const valid = images.filter((i) => i.url);
      if (!existing && valid.length === 0) return { ok: true };
      try {
        const body = {
          entityType,
          entityId,
          title: `${name} Gallery`,
          description: `Gallery for ${name}`,
          category: 'gallery',
          images: valid,
        };
        const res = await fetch(existing ? `/api/gallery/${existing.id || existing._id}` : '/api/gallery', {
          method: existing ? 'PUT' : 'POST',
          credentials: 'include',
          headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(body),
        });
        const result = await res.json().catch(() => ({}));
        if (!res.ok || !result.success) return { ok: false, error: describeApiError(result, `Gallery save failed (${res.status})`) };
        if (!existing && result.data) setExisting(result.data);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },
    [images, existing, entityType]
  );

  return { images, setImages, existing, ready, load, save };
}
