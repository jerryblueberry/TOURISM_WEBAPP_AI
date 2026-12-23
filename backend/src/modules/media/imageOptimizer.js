import sharp from 'sharp';
import { assertPixelBudget } from './uploadSafety.js';

/**
 * One compression policy for every image the admin uploads (countries, treks, tours, galleries …).
 *
 * - Photos become WebP at quality 82: visually the same as the original at normal viewing size, and
 *   typically 60-80% smaller than the camera JPEG.
 * - The long edge is capped at 2560px (retina hero images stay sharp; 8000px phone photos do not
 *   waste disk).
 * - EXIF orientation is applied and all metadata (GPS location, camera serial) is stripped.
 * - If re-encoding would not make the file smaller, the original bytes are kept.
 */
export const OPTIMIZE = {
  maxEdge: 2560,
  quality: 82,
  effort: 4,
};

const KEEP_AS_IS_BELOW = 120 * 1024; // already tiny: re-encoding only adds generation loss

export async function optimizeImage(buffer, { mime, maxEdge = OPTIMIZE.maxEdge, quality = OPTIMIZE.quality } = {}) {
  const animated = mime === 'image/gif';
  const input = sharp(buffer, { failOn: 'none', animated });
  const meta = await input.metadata();
  assertPixelBudget(meta.width, meta.height);

  // `pages` > 1 means animated; sharp reports the frame height only for the whole strip.
  const width = meta.width || null;
  const height = meta.pageHeight || meta.height || null;
  const longEdge = Math.max(width || 0, height || 0);
  const needsResize = longEdge > maxEdge;

  const tiny = await sharp(buffer, { failOn: 'none' })
    .rotate()
    .resize(16)
    .webp({ quality: 20 })
    .toBuffer();
  const blurHash = `data:image/webp;base64,${tiny.toString('base64')}`;

  let pipeline = sharp(buffer, { failOn: 'none', animated }).rotate();
  if (needsResize) pipeline = pipeline.resize({ width: maxEdge, height: maxEdge, fit: 'inside', withoutEnlargement: true });

  const optimized = await pipeline
    .webp({
      quality,
      effort: OPTIMIZE.effort,
      smartSubsample: true,
      alphaQuality: 90,
    })
    .toBuffer({ resolveWithObject: true });

  // Never keep a file that carries EXIF (GPS, camera serial) or a rotation flag: it must be re-encoded.
  const cleanMetadata = !meta.exif && !(meta.orientation && meta.orientation > 1);
  const keepOriginal =
    !needsResize &&
    cleanMetadata &&
    (buffer.length < KEEP_AS_IS_BELOW || optimized.data.length >= buffer.length) &&
    (mime === 'image/webp' || mime === 'image/jpeg' || mime === 'image/png');

  if (keepOriginal) {
    return {
      buffer,
      mime,
      ext: mime === 'image/jpeg' ? '.jpg' : mime === 'image/png' ? '.png' : '.webp',
      width,
      height,
      blurHash,
      optimized: false,
    };
  }

  return {
    buffer: optimized.data,
    mime: 'image/webp',
    ext: '.webp',
    width: optimized.info.width,
    height: optimized.info.pageHeight || optimized.info.height,
    blurHash,
    optimized: true,
  };
}
