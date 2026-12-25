import sharp from 'sharp';
import { getStorage } from './storage.js';

/** Longest edge of the admin preview. The original stays available in the details dialog. */
export const THUMB_EDGE = 320;

const inflight = new Map();

/** `treks/everest/gallery/uuid.webp` → `treks/everest/gallery/uuid-thumb.webp` */
export function thumbPathOf(assetPath) {
  const path = String(assetPath || '').replace(/\\/g, '/');
  if (!path || path.includes('..')) return '';
  const slash = path.lastIndexOf('/');
  const dir = slash >= 0 ? path.slice(0, slash + 1) : '';
  const file = slash >= 0 ? path.slice(slash + 1) : path;
  const stem = file.replace(/\.[a-z0-9]+$/i, '');
  if (!stem || stem.endsWith('-thumb')) return '';
  return `${dir}${stem}-thumb.webp`;
}

/** Same host and folder as the original, with the preview file name. */
export function thumbUrlOf(asset) {
  const thumbPath = thumbPathOf(asset?.path);
  if (!thumbPath || !asset?.url) return '';
  const file = String(asset.path).split('/').pop();
  const thumbFile = thumbPath.split('/').pop();
  if (!file || !String(asset.url).includes(file)) return '';
  return String(asset.url).replace(file, thumbFile);
}

async function writeThumb(assetPath) {
  const storage = getStorage();
  const thumbPath = thumbPathOf(assetPath);
  if (!thumbPath) return '';
  if (storage.exists(thumbPath)) return thumbPath;
  const original = await storage.get(assetPath);
  const buffer = await sharp(original, { failOn: 'none' })
    .rotate()
    .resize({ width: THUMB_EDGE, height: THUMB_EDGE, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 68 })
    .toBuffer();
  await storage.put(thumbPath, buffer, { contentType: 'image/webp' });
  return thumbPath;
}

/** Create the preview once. Concurrent requests for the same file share one job. */
export function ensureThumb(assetPath) {
  const thumbPath = thumbPathOf(assetPath);
  if (!thumbPath) return Promise.resolve('');
  const storage = getStorage();
  if (storage.exists(thumbPath)) return Promise.resolve(thumbPath);
  const pending = inflight.get(thumbPath);
  if (pending) return pending;
  const job = writeThumb(assetPath).finally(() => inflight.delete(thumbPath));
  inflight.set(thumbPath, job);
  return job;
}

export async function deleteThumb(assetPath) {
  const thumbPath = thumbPathOf(assetPath);
  if (!thumbPath) return false;
  return getStorage().delete(thumbPath);
}

/** Make previews for the files on this page. A failed preview leaves the original in place. */
export async function ensureThumbs(items, concurrency = 4) {
  const queue = [...(items || [])];
  const workers = Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
    while (queue.length) {
      const item = queue.shift();
      if (!item || item.isDocument || !item.path) continue;
      try {
        await ensureThumb(item.path);
        item.thumbUrl = thumbUrlOf(item) || null;
      } catch {
        item.thumbUrl = null;
      }
    }
  });
  await Promise.all(workers);
  return items;
}
