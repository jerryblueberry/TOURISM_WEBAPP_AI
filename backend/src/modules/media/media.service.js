import { randomUUID, createHash } from 'crypto';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../lib/errors.js';
import { getStorage } from './storage.js';
import { validateImageUpload, validateDocumentUpload } from './uploadSafety.js';
import { optimizeImage } from './imageOptimizer.js';
import { deleteThumb, ensureThumb } from './mediaThumb.js';
import { warmUpload } from './photoWarmup.js';
import { normalizeFolder, buildMediaPath } from './mediaPaths.js';
import { writeAudit } from '../audit/audit.service.js';
import { assertStorageQuota, bumpStorageUsed } from '../../lib/entitlements.js';

const percent = (before, after) => (before > 0 ? Math.max(0, Math.round((1 - after / before) * 100)) : 0);

/**
 * The one upload pipeline for every admin upload (countries, regions, tours, treks, galleries …):
 *
 *   validate (magic bytes) → dedupe → compress to WebP → write to <scope>/<entity>/<uuid>.webp → record
 *
 * Images are optimized synchronously, so the URL returned here is the final one and the asset is
 * READY immediately (no background job, no later URL change that would leave a stale original).
 */
export async function saveUpload(file, { folder = 'general', alt, actorId, requestId } = {}) {
  if (!file) throw new AppError('No file uploaded', 400);

  const normalizedFolder = normalizeFolder(folder);
  // PDFs are only accepted in a `documents` folder (documents/… or e.g. treks/documents).
  const isDocument = normalizedFolder.split('/').includes('documents');

  await assertStorageQuota(file.size);

  const kind = isDocument ? await validateDocumentUpload(file) : await validateImageUpload(file);
  const checksum = createHash('sha256').update(file.buffer).digest('hex');

  // Same file uploaded twice into the same folder: reuse it. (Never across folders, so deleting one
  // entity's folder can't remove an image another entity is using.)
  const existing = await prisma.mediaAsset.findFirst({
    where: { checksum, folder: normalizedFolder, status: 'READY' },
  });
  if (existing) {
    if (existing.path && existing.mimeType !== 'application/pdf') await ensureThumb(existing.path).catch(() => {});
    return {
      success: true,
      deduped: true,
      url: existing.url,
      publicId: existing.id,
      path: existing.path,
      mimeType: existing.mimeType,
      size: existing.size,
      folder: normalizedFolder,
      asset: existing,
    };
  }

  let output;
  if (isDocument) {
    output = { buffer: file.buffer, mime: kind.mime, ext: kind.ext, width: null, height: null, blurHash: null, optimized: false };
  } else {
    try {
      output = await optimizeImage(file.buffer, { mime: kind.mime });
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError('This image could not be processed. Try saving it as JPG or PNG and upload again.', 400);
    }
  }

  const relativePath = buildMediaPath({ folder: normalizedFolder, id: randomUUID(), ext: output.ext });
  const storage = getStorage();
  const put = await storage.put(relativePath, output.buffer, { contentType: output.mime });
  if (!isDocument) await ensureThumb(put.path).catch(() => {});

  let asset;
  try {
    asset = await prisma.mediaAsset.create({
      data: {
        storageProvider: 'LOCAL',
        status: 'READY',
        path: put.path,
        url: put.url,
        mimeType: output.mime,
        size: output.buffer.length,
        width: output.width,
        height: output.height,
        checksum,
        blurHash: output.blurHash,
        alt: alt || null,
        folder: normalizedFolder,
      },
    });
  } catch (err) {
    await storage.delete(relativePath); // never leave a file the database doesn't know about
    throw err;
  }

  await bumpStorageUsed(output.buffer.length);
  if (!isDocument) warmUpload({ url: asset.url, folder: normalizedFolder }); // in the background

  await writeAudit({
    actorType: 'admin',
    actorId: actorId || null,
    action: 'media.upload',
    meta: {
      mediaId: asset.id,
      folder: normalizedFolder,
      mime: output.mime,
      originalSize: file.size,
      size: output.buffer.length,
    },
    requestId,
  });

  return {
    success: true,
    url: asset.url,
    publicId: asset.id,
    path: asset.path,
    mimeType: asset.mimeType,
    size: asset.size,
    folder: normalizedFolder,
    status: asset.status,
    optimization: {
      originalSize: file.size,
      size: output.buffer.length,
      savedPercent: percent(file.size, output.buffer.length),
      optimized: output.optimized,
    },
    asset,
  };
}

export async function deleteLocalAsset(assetId, { actorId, requestId } = {}) {
  const asset = await prisma.mediaAsset.findFirst({ where: { id: assetId } });
  if (!asset) throw new AppError('Media not found', 404);

  const storage = getStorage();
  if (asset.path) {
    await storage.delete(asset.path);
    await deleteThumb(asset.path);
  }
  // Responsive variants made by the legacy background job live next to the main file.
  if (asset.variants && typeof asset.variants === 'object' && asset.path) {
    const dir = asset.path.split('/').slice(0, -1).join('/');
    for (const url of Object.values(asset.variants)) {
      const name = String(url).split('/').pop();
      if (name && dir) await storage.delete(`${dir}/${name}`);
    }
  }

  await prisma.mediaAsset.delete({ where: { id: asset.id } });
  if (asset.size) await bumpStorageUsed(-asset.size);

  await writeAudit({
    actorType: 'admin',
    actorId: actorId || null,
    action: 'media.delete',
    meta: { mediaId: assetId, folder: asset.folder },
    requestId,
  });

  return { success: true };
}

export async function listMedia({ folder, limit = 50 } = {}) {
  return prisma.mediaAsset.findMany({
    where: folder ? { folder: { startsWith: normalizeFolder(folder) } } : {},
    orderBy: { createdAt: 'desc' },
    take: Math.min(Number(limit) || 50, 100),
  });
}
