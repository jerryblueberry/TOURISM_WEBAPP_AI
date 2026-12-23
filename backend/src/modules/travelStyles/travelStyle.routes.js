import { Router } from 'express';
import { asyncHandler } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth } from '../../middleware/auth.js';
import { styleUsage } from './travelStyle.hooks.js';
import { canonicalCategory } from './travelStyle.mapper.js';

const router = Router();

/**
 * Counts for the admin styles dashboard. Mounted before the generic CRUD router so
 * `/travel-styles/summary` is not mistaken for a style slug.
 */
router.get(
  '/summary',
  requireAuth,
  asyncHandler(async (_req, res) => {
    const [rows, usage] = await Promise.all([
      prisma.travelStyle.findMany({ select: { slug: true, name: true, status: true, visible: true, settings: true } }),
      styleUsage(),
    ]);

    const byCategory = {};
    let featured = 0;
    for (const r of rows) {
      const settings = r.settings && typeof r.settings === 'object' ? r.settings : {};
      const category = canonicalCategory(settings.category) || 'Other';
      byCategory[category] = (byCategory[category] || 0) + 1;
      if (settings.featured) featured += 1;
    }

    res.json({
      success: true,
      data: {
        total: rows.length,
        published: rows.filter((r) => r.status === 'PUBLISHED').length,
        draft: rows.filter((r) => r.status === 'DRAFT').length,
        archived: rows.filter((r) => r.status === 'ARCHIVED').length,
        hidden: rows.filter((r) => !r.visible).length,
        featured,
        unused: rows.filter((r) => !usage[r.slug]).length,
        byCategory,
        usage,
        // Lets the admin hide suggestions that already exist
        slugs: rows.map((r) => r.slug),
        names: rows.map((r) => r.name),
      },
    });
  })
);

export default router;
