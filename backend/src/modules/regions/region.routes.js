import { Router } from 'express';
import { asyncHandler } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth } from '../../middleware/auth.js';

const router = Router();

/**
 * Counts for the admin regions dashboard. Mounted before the generic CRUD router so
 * `/regions/summary` is not mistaken for a region slug.
 */
router.get(
  '/summary',
  requireAuth,
  asyncHandler(async (_req, res) => {
    const [total, published, draft, archived, hidden, featured, byCountry] = await Promise.all([
      prisma.region.count(),
      prisma.region.count({ where: { status: 'PUBLISHED' } }),
      prisma.region.count({ where: { status: 'DRAFT' } }),
      prisma.region.count({ where: { status: 'ARCHIVED' } }),
      prisma.region.count({ where: { visible: false } }),
      prisma.region.count({ where: { featured: true } }),
      prisma.region.groupBy({ by: ['countryId'], _count: { _all: true } }),
    ]);
    res.json({
      success: true,
      data: {
        total,
        published,
        draft,
        archived,
        hidden,
        featured,
        byCountry: Object.fromEntries(byCountry.map((c) => [c.countryId, c._count._all])),
      },
    });
  })
);

export default router;
