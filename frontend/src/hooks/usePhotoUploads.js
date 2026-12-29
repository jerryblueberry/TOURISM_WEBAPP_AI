'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { csrfHeadersAsync } from '@/lib/csrf';

/** What the server accepts (backend/src/modules/media/uploadSafety.js). iPhones convert HEIC to JPEG for this list. */
export const PHOTO_TYPES = 'image/jpeg,image/png,image/webp,image/avif,image/gif';
export const PHOTO_MAX_MB = 15;
const PARALLEL = 2;

function problemWith(file) {
  if (!PHOTO_TYPES.split(',').includes(file.type)) return 'Use a JPG, PNG, WebP, AVIF or GIF photo.';
  if (file.size > PHOTO_MAX_MB * 1024 * 1024) return `Larger than ${PHOTO_MAX_MB} MB.`;
  return '';
}

/** Sends one file. XMLHttpRequest because fetch cannot report upload progress. */
function send(file, folder, { onProgress, onStart }) {
  return new Promise((resolve, reject) => {
    csrfHeadersAsync()
      .then((headers) => {
        const xhr = new XMLHttpRequest();
        if (onStart(xhr) === false) return reject(new Error('Cancelled'));
        xhr.open('POST', '/api/upload');
        xhr.withCredentials = true;
        Object.entries(headers).forEach(([name, value]) => xhr.setRequestHeader(name, value));
        xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
        xhr.onerror = () => reject(new Error('Connection lost. Try again.'));
        xhr.onabort = () => reject(new Error('Cancelled'));
        xhr.onload = () => {
          let result = {};
          try {
            result = JSON.parse(xhr.responseText);
          } catch {
            /* the status below explains it */
          }
          const photo = result.data || result;
          if (xhr.status < 200 || xhr.status >= 300 || !result.success || !photo.url) {
            return reject(new Error(result.error || result.message || `Upload failed (${xhr.status}).`));
          }
          resolve({
            url: photo.url,
            publicId: photo.publicId || photo.public_id || '',
            alt: '',
            caption: '',
            width: photo.width || 0,
            height: photo.height || 0,
            format: photo.format || '',
            bytes: photo.bytes || 0,
            folder: photo.folder || '',
            isPrimary: false,
          });
        };
        const body = new FormData();
        body.append('file', file);
        if (folder) body.append('folder', folder);
        xhr.send(body);
      })
      .catch(reject);
  });
}

/**
 * Upload queue for photos. Two at a time, delivered in the order they were chosen.
 * A failed photo stays in `items` with its reason, so it can be tried again or dismissed.
 */
export default function usePhotoUploads({ folder, onUploaded }) {
  const [items, setItems] = useState([]); // { id, name, file, preview, status, progress, error }
  const queue = useRef([]);
  const requests = useRef(new Map());
  const options = useRef({});
  options.current = { folder, onUploaded };

  const update = useCallback((next) => {
    queue.current = next;
    setItems(next);
  }, []);

  const patch = useCallback(
    (id, changes) => update(queue.current.map((item) => (item.id === id ? { ...item, ...changes } : item))),
    [update]
  );

  /** Hands over finished photos, waiting for earlier ones that are still on their way. */
  const deliver = useCallback(() => {
    const ready = [];
    for (const item of queue.current) {
      if (item.status === 'waiting' || item.status === 'uploading') break;
      if (item.status === 'done') ready.push(item);
    }
    if (!ready.length) return;
    update(queue.current.filter((item) => !ready.includes(item)));
    ready.forEach((item) => URL.revokeObjectURL(item.preview));
    options.current.onUploaded(ready.map((item) => item.photo));
  }, [update]);

  const run = useCallback(() => {
    while (requests.current.size < PARALLEL) {
      const next = queue.current.find((item) => item.status === 'waiting');
      if (!next) return;
      const { id, file } = next;
      requests.current.set(id, null);
      patch(id, { status: 'uploading', progress: 0, error: '' });
      send(file, options.current.folder, {
        onProgress: (progress) => patch(id, { progress }),
        onStart: (xhr) => {
          if (!queue.current.some((item) => item.id === id)) return false; // dismissed meanwhile
          requests.current.set(id, xhr);
          return true;
        },
      })
        .then((photo) => patch(id, { status: 'done', photo }))
        .catch((error) => patch(id, { status: 'failed', error: error.message }))
        .finally(() => {
          requests.current.delete(id);
          deliver();
          run();
        });
    }
  }, [patch, deliver]);

  const add = useCallback(
    (files) => {
      const added = files.map((file) => {
        const error = problemWith(file);
        return {
          id: crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`,
          name: file.name,
          file,
          preview: URL.createObjectURL(file),
          status: error ? 'failed' : 'waiting',
          progress: 0,
          error,
          canRetry: !error,
        };
      });
      update([...queue.current, ...added]);
      run();
    },
    [update, run]
  );

  const retry = useCallback(
    (id) => {
      patch(id, { status: 'waiting', error: '' });
      run();
    },
    [patch, run]
  );

  const dismiss = useCallback(
    (id) => {
      const item = queue.current.find((entry) => entry.id === id);
      if (!item) return;
      URL.revokeObjectURL(item.preview);
      update(queue.current.filter((entry) => entry.id !== id));
      requests.current.get(id)?.abort();
      deliver();
    },
    [update, deliver]
  );

  useEffect(() => {
    const active = requests.current;
    return () => {
      const pending = queue.current;
      queue.current = [];
      pending.forEach((item) => URL.revokeObjectURL(item.preview));
      active.forEach((xhr) => xhr?.abort());
    };
  }, []);

  return {
    items,
    uploading: items.filter((item) => item.status === 'waiting' || item.status === 'uploading').length,
    add,
    retry,
    dismiss,
  };
}
