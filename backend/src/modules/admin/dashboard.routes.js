import { Router } from 'express';
import { prisma } from '../../lib/prisma.js';
import { asyncHandler } from '../../lib/errors.js';
import { requireAuth } from '../../middleware/auth.js';

const router = Router();

/** Numbers for the admin home page. Counts only, so the page never downloads whole records just to show a total. */
router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const [countries, regions, treks, tours, inquiries] = await Promise.all([
      prisma.country.count(),
      prisma.region.count(),
      // Same rows the admin trek list shows
      prisma.trek.count({ where: { deletedAt: null } }),
      prisma.tour.count(),
      prisma.inquiry.count({ where: { status: 'NEW' } }),
    ]);
    res.set('Cache-Control', 'private, no-store');
    res.json({ success: true, countries, regions, treks, tours, inquiries });
  })
);

export default router;
