import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth } from '../../middleware/auth.js';
import { createRateLimiter } from '../../middleware/rateLimit.js';
import { suggestSeo } from './blog.seo.js';
import { cleanFaqs, cleanSections } from './blog.mapper.js';

const router = Router();

/**
 * Mounted before the generic CRUD router so these paths are not mistaken for a post slug.
 */

/** Counts for the admin dashboard cards and tab badges. */
router.get(
  '/summary',
  requireAuth,
  asyncHandler(async (_req, res) => {
    const [total, published, draft, scheduled, archived, hidden, featured, byCategory] = await Promise.all([
      prisma.blog.count(),
      prisma.blog.count({ where: { status: 'PUBLISHED', visible: true } }),
      prisma.blog.count({ where: { status: 'DRAFT' } }),
      prisma.blog.count({ where: { status: 'SCHEDULED' } }),
      prisma.blog.count({ where: { status: 'ARCHIVED' } }),
      prisma.blog.count({ where: { visible: false } }),
      prisma.blog.count({ where: { featured: true } }),
      prisma.blog.groupBy({ by: ['category'], _count: { _all: true } }),
    ]);
    res.json({
      success: true,
      data: {
        total,
        published,
        draft,
        scheduled,
        archived,
        hidden,
        featured,
        byCategory: Object.fromEntries(byCategory.map((c) => [c.category || 'uncategorised', c._count._all])),
      },
    });
  })
);

/** Public: categories that have live posts (feeds the blog filter chips and the site menu). */
router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const rows = await prisma.blog.groupBy({
      by: ['category'],
      where: { status: 'PUBLISHED', visible: true },
      _count: { _all: true },
      _max: { publishedAt: true },
    });
    const data = rows
      .filter((r) => r.category)
      .map((r) => ({ category: r.category, count: r._count._all, latest: r._max.publishedAt }))
      .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
    res.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
    res.json({ success: true, data });
  })
);

const seoBody = z.object({
  title: z.string().trim().min(1).max(200),
  excerpt: z.string().trim().max(600).optional().default(''),
  category: z.string().trim().max(60).optional().default(''),
  language: z.enum(['en', 'fr']).optional().default('en'),
  sections: z.array(z.unknown()).max(60).optional().default([]),
});

// AI calls are expensive: 12 requests / minute / admin.
const limiter = createRateLimiter({
  windowMs: 60_000,
  max: 12,
  keyFn: (req) => `blog-seo:${req.admin?.id || req.ip}`,
  message: 'Too many AI requests. Please wait a moment and try again.',
});

/** Admin: AI-drafted search title, description, summary, keywords and tags for the post being edited. */
router.post(
  '/seo-suggest',
  requireAuth,
  limiter,
  asyncHandler(async (req, res) => {
    const body = seoBody.safeParse(req.body);
    if (!body.success) throw new AppError('Add a title and some article text first.', 400);
    const { title, excerpt, category, language, sections } = body.data;
    const post = { title, excerpt, category, sections: cleanSections(sections), faqs: cleanFaqs([]) };
    res.json({ success: true, ...(await suggestSeo(post, { language })) });
  })
);

export default router;
