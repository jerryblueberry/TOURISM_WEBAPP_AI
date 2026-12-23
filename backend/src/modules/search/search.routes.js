import { Router } from 'express';
import { prisma } from '../../lib/prisma.js';
import { asyncHandler } from '../../lib/errors.js';
import { buildIndex, searchIndex } from './search.service.js';

const router = Router();
const TTL_MS = 60 * 1000;
let cached = null; // { expires, index: Promise }

const live = { visible: true, status: 'PUBLISHED' };
const place = { select: { name: true, slug: true } };

async function loadIndex() {
  const [countries, regions, treks, tours] = await Promise.all([
    prisma.country.findMany({
      where: live,
      select: { id: true, name: true, slug: true, image: true, featured: true, translations: true },
    }),
    prisma.region.findMany({
      where: live,
      select: { id: true, name: true, slug: true, image: true, featured: true, translations: true, country: place },
    }),
    prisma.trek.findMany({
      where: { ...live, deletedAt: null },
      select: {
        id: true, title: true, slug: true, summary: true, durationDays: true, featuredImage: true, featured: true,
        translations: true, regionId: true, country: place, region: place,
      },
    }),
    prisma.tour.findMany({
      where: live,
      select: {
        id: true, title: true, slug: true, heroImage: true, featured: true, content: true, translations: true,
        regionId: true, country: place, region: place,
      },
    }),
  ]);
  return buildIndex({ countries, regions, treks, tours });
}

function getIndex() {
  if (!cached || Date.now() > cached.expires) {
    const index = loadIndex();
    cached = { expires: Date.now() + TTL_MS, index };
    index.catch(() => {
      cached = null; // try again on the next search
    });
  }
  return cached.index;
}

/** GET /search?q=&lang=en|fr. An empty `q` returns a few featured treks as suggestions. */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const items = searchIndex(await getIndex(), { q: String(req.query.q || ''), lang: String(req.query.lang || 'en') });
    res.set('Cache-Control', 'public, max-age=60');
    res.json({ success: true, items });
  })
);

export default router;
