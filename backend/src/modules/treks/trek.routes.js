import { Router } from 'express';
import { asyncHandler } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth } from '../../middleware/auth.js';

const router = Router();

const PUBLIC_TREK = { visible: true, status: 'PUBLISHED', deletedAt: null };
const PUBLIC_CACHE = 'public, max-age=60, s-maxage=300, stale-while-revalidate=600';

/**
 * Filter options and catalogue counts for /treks.
 * One small response, so the listing page does not download every trek just to fill the dropdowns.
 */
router.get(
  '/filters',
  asyncHandler(async (_req, res) => {
    const [difficultyRows, countries, regions, total, featured] = await Promise.all([
      prisma.trek.groupBy({
        by: ['difficulty'],
        where: { ...PUBLIC_TREK, difficulty: { not: null } },
        _count: { _all: true },
      }),
      prisma.country.findMany({
        where: { visible: true, treks: { some: PUBLIC_TREK } },
        select: { slug: true, name: true },
        orderBy: { name: 'asc' },
      }),
      prisma.region.findMany({
        where: { visible: true, treks: { some: PUBLIC_TREK } },
        select: { slug: true, name: true, country: { select: { slug: true } } },
        orderBy: { name: 'asc' },
      }),
      prisma.trek.count({ where: PUBLIC_TREK }),
      prisma.trek.count({ where: { ...PUBLIC_TREK, featured: true } }),
    ]);

    res.set('Cache-Control', PUBLIC_CACHE);
    res.json({
      success: true,
      data: {
        total,
        featured,
        difficulties: difficultyRows
          .map((row) => row.difficulty)
          .filter(Boolean)
          .sort(),
        countries,
        regions: regions.map((region) => ({
          slug: region.slug,
          name: region.name,
          country: region.country?.slug || '',
        })),
      },
    });
  })
);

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
