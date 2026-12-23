import { Router } from 'express';
import { asyncHandler } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth } from '../../middleware/auth.js';

const router = Router();

/**
 * Counts for the admin treks dashboard. Mounted before the generic CRUD router so
 * `/treks/summary` is not mistaken for a trek slug.
 */
router.get(
  '/summary',
  requireAuth,
  asyncHandler(async (_req, res) => {
    const [total, published, draft, archived, hidden, featured, withoutItinerary, byDifficulty] = await Promise.all([
      prisma.trek.count({ where: { deletedAt: null } }),
      prisma.trek.count({ where: { deletedAt: null, status: 'PUBLISHED' } }),
      prisma.trek.count({ where: { deletedAt: null, status: 'DRAFT' } }),
      prisma.trek.count({ where: { deletedAt: null, status: 'ARCHIVED' } }),
      prisma.trek.count({ where: { deletedAt: null, visible: false } }),
      prisma.trek.count({ where: { deletedAt: null, featured: true } }),
      prisma.trek.count({ where: { deletedAt: null, itineraryDays: { none: {} } } }),
      prisma.trek.groupBy({ by: ['difficulty'], where: { deletedAt: null }, _count: { _all: true } }),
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
        withoutItinerary,
        byDifficulty: Object.fromEntries(byDifficulty.map((d) => [d.difficulty || 'UNSET', d._count._all])),
      },
    });
  })
);

export default router;
