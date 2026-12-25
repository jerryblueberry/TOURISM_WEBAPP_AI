import { asyncHandler, AppError } from '../../lib/errors.js';
import * as mediaService from './media.service.js';
import { findMediaUsage, listAdminMedia, mediaSummary, updateMediaAlt } from './media.admin.js';
import { ensureThumbs } from './mediaThumb.js';

function toClientPayload(result) {
  return {
    success: true,
    deduped: Boolean(result.deduped),
    url: result.url,
    publicId: result.publicId,
    path: result.path,
    mimeType: result.mimeType,
    size: result.size,
    status: result.status,
    folder: result.folder,
    optimization: result.optimization,
    asset: result.asset,
    // Legacy gallery / trek upload components expect data.url + public_id
    data: {
      url: result.url,
      public_id: result.publicId,
      publicId: result.publicId,
      cloudinaryId: result.publicId,
      path: result.path,
      folder: result.folder,
      mimeType: result.mimeType,
      size: result.size,
      width: result.asset?.width,
      height: result.asset?.height,
      alt: result.asset?.alt || '',
    },
  };
}

export const upload = asyncHandler(async (req, res) => {
  const folder = req.body?.folder || 'general';
  const alt = req.body?.alt;
  const files = [];
  if (Array.isArray(req.files) && req.files.length) files.push(...req.files);
  else if (req.file) files.push(req.file);

  if (!files.length) throw new AppError('No file uploaded', 400);

  const results = [];
  for (const file of files) {
    const result = await mediaService.saveUpload(file, {
      folder,
      alt,
      actorId: req.admin?.id,
      requestId: req.requestId,
    });
    results.push(toClientPayload(result));
  }

  if (results.length === 1) {
    return res.status(201).json(results[0]);
  }
  res.status(201).json({ success: true, items: results, count: results.length });
});

export const remove = asyncHandler(async (req, res) => {
  const id = req.body.publicId || req.body.id || req.params.id;
  const result = await mediaService.deleteLocalAsset(id, {
    actorId: req.admin?.id,
    requestId: req.requestId,
  });
  res.json(result);
});

export const list = asyncHandler(async (req, res) => {
  const { items, total, page, limit } = await listAdminMedia(req.query);
  await ensureThumbs(items);
  res.json({ success: true, items, total, page, limit });
});

export const summary = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: await mediaSummary() });
});

export const usage = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await findMediaUsage(req.params.id) });
});

export const update = asyncHandler(async (req, res) => {
  const item = await updateMediaAlt(req.params.id, req.body?.alt);
  res.json({ success: true, item });
});
