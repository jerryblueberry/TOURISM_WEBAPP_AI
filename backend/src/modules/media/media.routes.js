import { Router } from 'express';
import multer from 'multer';
import { requireAuth } from '../../middleware/auth.js';
import * as ctrl from './media.controller.js';

const upload = multer({
  storage: multer.memoryStorage(),
  // 20MB is the document cap; images are limited to 15MB in uploadSafety.js
  limits: { fileSize: 20 * 1024 * 1024, files: 20 },
});

/** Accept single `file`, repeated `file`, or `files[]` for multi-upload */
const acceptImages = upload.fields([
  { name: 'file', maxCount: 20 },
  { name: 'files', maxCount: 20 },
]);

function normalizeFiles(req, _res, next) {
  const collected = [];
  if (req.files?.file) collected.push(...req.files.file);
  if (req.files?.files) collected.push(...req.files.files);
  if (req.file) collected.push(req.file);
  req.files = collected;
  req.file = collected[0];
  next();
}

const router = Router();

router.get('/', requireAuth, ctrl.list);
router.get('/summary', requireAuth, ctrl.summary);
router.get('/:id/usage', requireAuth, ctrl.usage);
router.patch('/:id', requireAuth, ctrl.update);
router.post('/', requireAuth, acceptImages, normalizeFiles, ctrl.upload);
router.post('/upload', requireAuth, acceptImages, normalizeFiles, ctrl.upload);
router.delete('/', requireAuth, ctrl.remove);
router.delete('/upload', requireAuth, ctrl.remove);
router.delete('/:id', requireAuth, ctrl.remove);

export default router;
