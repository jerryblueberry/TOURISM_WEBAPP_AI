import { Router } from 'express';
import { asyncHandler } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth } from '../../middleware/auth.js';

const router = Router();

/**
 * Counts for the admin travel-info dashboard. Mounted before the generic CRUD router so
 * `/travel-info/summary` is not mistaken for a guide slug.
 */
router.get(
  '/summary',
  requireAuth,
  asyncHandler(async (_req, res) => {
    const [total, published, draft, archived, hidden, featured, byCategory] = await Promise.all([
      prisma.travelInfo.count(),
      prisma.travelInfo.count({ where: { status: 'PUBLISHED' } }),
      prisma.travelInfo.count({ where: { status: 'DRAFT' } }),
      prisma.travelInfo.count({ where: { status: 'ARCHIVED' } }),
      prisma.travelInfo.count({ where: { visible: false } }),
      prisma.travelInfo.count({ where: { featured: true } }),
      prisma.travelInfo.groupBy({ by: ['category'], _count: { _all: true } }),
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
        byCategory: Object.fromEntries(byCategory.map((c) => [c.category || 'general', c._count._all])),
      },
    });
  })
);

export default router;
