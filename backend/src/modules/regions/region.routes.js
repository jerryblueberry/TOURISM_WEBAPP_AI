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
    // One read is enough for the dashboard cards. Seven COUNT queries added latency on the VPS.
    const rows = await prisma.region.findMany({
      select: { status: true, visible: true, featured: true, countryId: true },
    });
    const byCountry = {};
    let published = 0;
    let draft = 0;
    let archived = 0;
    let hidden = 0;
    let featured = 0;
    for (const row of rows) {
      if (row.status === 'PUBLISHED') published += 1;
      else if (row.status === 'DRAFT') draft += 1;
      else if (row.status === 'ARCHIVED') archived += 1;
      if (!row.visible) hidden += 1;
      if (row.featured) featured += 1;
      byCountry[row.countryId] = (byCountry[row.countryId] || 0) + 1;
    }
    res.json({
      success: true,
      data: {
        total: rows.length,
        published,
        draft,
        archived,
        hidden,
        featured,
        byCountry,
      },
    });
  })
);

export default router;
