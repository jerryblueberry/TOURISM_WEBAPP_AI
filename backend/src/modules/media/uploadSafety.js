import { fileTypeFromBuffer } from 'file-type';
import { AppError } from '../../lib/errors.js';

const ALLOWED = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);

const MAX_BYTES = 15 * 1024 * 1024;
const MAX_PIXELS = 40_000_000; // decompression bomb guard

export async function validateImageUpload(file) {
  if (!file?.buffer?.length) throw new AppError('No file uploaded', 400);
  if (file.size > MAX_BYTES) throw new AppError('File too large (max 15MB)', 400);

  const detected = await fileTypeFromBuffer(file.buffer);
  const mime = detected?.mime || file.mimetype;
  if (!mime || !ALLOWED.has(mime)) {
    throw new AppError(`Unsupported file type: ${mime || 'unknown'}. SVG and non-images are rejected.`, 400);
  }

  // Extension from detected type only — never trust user filename
  const ext =
    mime === 'image/jpeg'
      ? '.jpg'
      : mime === 'image/png'
        ? '.png'
        : mime === 'image/webp'
          ? '.webp'
          : mime === 'image/avif'
            ? '.avif'
            : mime === 'image/gif'
              ? '.gif'
              : '.bin';

  return { mime, ext };
}

const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024;

/** PDFs (trek brochures, itineraries …). Only accepted in the `documents` scope; stored untouched. */
export async function validateDocumentUpload(file) {
  if (!file?.buffer?.length) throw new AppError('No file uploaded', 400);
  if (file.size > MAX_DOCUMENT_BYTES) throw new AppError('Document too large (max 20MB)', 400);
  const detected = await fileTypeFromBuffer(file.buffer);
  if (detected?.mime !== 'application/pdf') {
    throw new AppError('Only PDF documents are accepted here', 400);
  }
  return { mime: 'application/pdf', ext: '.pdf' };
}

export function assertPixelBudget(width, height) {
  if (width && height && width * height > MAX_PIXELS) {
    throw new AppError('Image dimensions too large', 400);
  }
}
