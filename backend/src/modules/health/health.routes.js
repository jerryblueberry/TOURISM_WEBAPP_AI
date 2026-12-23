import { Router } from 'express';
import fs from 'fs';
import { prisma } from '../../lib/prisma.js';
import { env } from '../../config/env.js';

const router = Router();

router.get('/healthz', (req, res) => {
  res.json({ ok: true });
});

router.get('/readyz', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    fs.accessSync(env.uploadDir);
    res.json({ ok: true, db: true, uploads: true });
  } catch (err) {
    res.status(503).json({ ok: false, error: err.message });
  }
});

export default router;
