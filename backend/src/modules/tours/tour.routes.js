import { Router } from 'express';
import { asyncHandler } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth } from '../../middleware/auth.js';

const router = Router();

/**
 * Counts for the admin tours dashboard. Mounted before the generic CRUD router so
 * `/tours/summary` is not mistaken for a tour slug.
 */
router.get(
  '/summary',
  requireAuth,
  asyncHandler(async (_req, res) => {
    const [total, published, draft, archived, hidden, featured, byType] = await Promise.all([
      prisma.tour.count(),
      prisma.tour.count({ where: { status: 'PUBLISHED' } }),
      prisma.tour.count({ where: { status: 'DRAFT' } }),
      prisma.tour.count({ where: { status: 'ARCHIVED' } }),
      prisma.tour.count({ where: { visible: false } }),
      prisma.tour.count({ where: { featured: true } }),
      prisma.tour.groupBy({ by: ['type'], _count: { _all: true } }),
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
        byType: Object.fromEntries(byType.map((t) => [t.type || 'other', t._count._all])),
      },
    });
  })
);

export default router;
