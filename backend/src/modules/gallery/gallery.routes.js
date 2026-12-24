import { Router } from 'express';
import { prisma } from '../../lib/prisma.js';
import { AppError, asyncHandler } from '../../lib/errors.js';
import { requireAuth, optionalAuth } from '../../middleware/auth.js';
import {
  createGallery,
  flattenGallery,
  gallerySummary,
  GALLERY_ENTITY_TYPES,
  listAdminGalleries,
  updateGallery as updateGalleryRecord,
} from './gallery.admin.js';

const router = Router();

/* ---------------------- entity enrichment (public site) ---------------------- */

const ENTITY_LABELS = {
  country: 'Country',
  region: 'Region',
  trek: 'Trek',
  tour: 'Tour',
  main: 'General',
  blog: 'Blog',
  travelStyle: 'Travel style',
  travelInfo: 'Travel guide',
};

/**
 * Resolve what each gallery belongs to (country / region / trek / tour …) in a handful of
 * batched queries, so the public site can show a real name and link back to the page.
 */
async function resolveEntities(galleries) {
  const idsByType = {};
  for (const g of galleries) {
    if (g.entityType === 'main') continue;
    (idsByType[g.entityType] ||= new Set()).add(g.entityId);
  }
  const ids = (t) => [...(idsByType[t] || [])];
  const [countries, regions, treks, tours, styles, infos, blogs] = await Promise.all([
    ids('country').length
      ? prisma.country.findMany({ where: { id: { in: ids('country') } }, select: { id: true, name: true, slug: true } })
      : [],
    ids('region').length
      ? prisma.region.findMany({
          where: { id: { in: ids('region') } },
          select: { id: true, name: true, slug: true, country: { select: { slug: true } } },
        })
      : [],
    ids('trek').length
      ? prisma.trek.findMany({
          where: { id: { in: ids('trek') } },
          select: { id: true, title: true, slug: true, country: { select: { slug: true } }, region: { select: { slug: true } } },
        })
      : [],
    ids('tour').length
      ? prisma.tour.findMany({ where: { id: { in: ids('tour') } }, select: { id: true, title: true, slug: true } })
      : [],
    ids('travelStyle').length
      ? prisma.travelStyle.findMany({ where: { id: { in: ids('travelStyle') } }, select: { id: true, name: true, slug: true } })
      : [],
    ids('travelInfo').length
      ? prisma.travelInfo.findMany({ where: { id: { in: ids('travelInfo') } }, select: { id: true, title: true, slug: true } })
      : [],
    ids('blog').length
      ? prisma.blog.findMany({ where: { id: { in: ids('blog') } }, select: { id: true, title: true, slug: true } })
      : [],
  ]);

  const map = new Map();
  const put = (type, id, name, href) => map.set(`${type}:${id}`, { name, href });
  countries.forEach((c) => put('country', c.id, c.name, `/${c.slug}`));
  regions.forEach((r) => put('region', r.id, r.name, r.country?.slug ? `/${r.country.slug}/${r.slug}` : null));
  treks.forEach((t) =>
    put('trek', t.id, t.title, t.country?.slug && t.region?.slug ? `/${t.country.slug}/${t.region.slug}/${t.slug}` : null)
  );
  tours.forEach((t) => put('tour', t.id, t.title, `/tours/${t.slug}`));
  styles.forEach((t) => put('travelStyle', t.id, t.name, `/styles/${t.slug}`));
  infos.forEach((t) => put('travelInfo', t.id, t.title, `/travel-info/${t.slug}`));
  blogs.forEach((t) => put('blog', t.id, t.title, null));
  return map;
}

/** Adds `_id`, `entity`, `cover`, `imageCount` so clients need no extra lookups. */
async function presentMany(galleries, { slim = false } = {}) {
  const entities = await resolveEntities(galleries);
  return galleries.map((g) => {
    const found = entities.get(`${g.entityType}:${g.entityId}`);
    const images = g.images || [];
    const cover = images.find((i) => i.isPrimary) || images[0] || null;
    const presented = {
      ...flattenGallery(g),
      imageCount: g._count?.images ?? images.length,
      cover: cover ? { url: cover.url, alt: cover.alt || g.title } : null,
      entity: {
        type: g.entityType,
        label: ENTITY_LABELS[g.entityType] || g.entityType,
        name: found?.name || (g.entityType === 'main' ? 'Yatra Himalaya' : null),
        href: found?.href || null,
      },
    };
    // The public catalogue only needs the cover. Dropping the photo list keeps the page light
    // when a gallery holds dozens of images. Entity lookups still return every photo.
    if (slim) delete presented.images;
    return presented;
  });
}

function cachePublicGallery(res) {
  res.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
}

/** Counts for the admin dashboard cards (admin only). */
router.get(
  '/summary',
  requireAuth,
  asyncHandler(async (_req, res) => {
    res.json({ success: true, data: await gallerySummary() });
  })
);

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const adminView = req.query.admin === 'true' && req.admin;

    if (adminView) {
      // Admin: filtered, sorted and paginated in the database; light rows unless images=full.
      const { items, total, page, limit } = await listAdminGalleries(req.query);
      const list = await presentMany(items);
      return res.json({ success: true, items: list, data: list, total, page, limit });
    }

    // Public visitors only ever see published, visible galleries that have photos
    const entityType = req.query.entityType ? String(req.query.entityType) : '';
    const entityId = req.query.entityId ? String(req.query.entityId) : '';
    if (entityType && !GALLERY_ENTITY_TYPES.includes(entityType)) {
      cachePublicGallery(res);
      return res.json({ success: true, items: [], data: [], total: 0 });
    }

    const where = {
      visible: true,
      status: 'PUBLISHED',
      images: { some: {} },
      ...(entityType ? { entityType } : {}),
      ...(entityId ? { entityId } : {}),
    };
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 100));
    // A page of one place (trek, country, …) still needs every photo. The gallery index only needs the cover.
    const full = Boolean(entityId) || req.query.images === 'full';
    const items = await prisma.gallery.findMany({
      where,
      include: full
        ? { images: { orderBy: { sortOrder: 'asc' } } }
        : {
            _count: { select: { images: true } },
            images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
          },
      orderBy: { updatedAt: 'desc' },
      take: limit,
    });
    const list = await presentMany(items, { slim: !full });
    cachePublicGallery(res);
    res.json({ success: true, items: list, data: list, total: list.length });
  })
);

router.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const item = await prisma.gallery.findFirst({
      where: {
        id: req.params.id,
        // Admins can open drafts / hidden galleries; the public cannot
        ...(req.admin ? {} : { visible: true, status: 'PUBLISHED' }),
      },
      include: { images: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!item) throw new AppError('Not found', 404);
    const [presented] = await presentMany([item]);
    if (!req.admin) cachePublicGallery(res);
    res.json({ success: true, item: presented, data: presented });
  })
);

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const item = await createGallery(req.body || {});
    const [presented] = await presentMany([item]);
    res.status(201).json({ success: true, item: presented, data: presented });
  })
);

/** PATCH / PUT: only the fields sent change; `images` (when sent) replaces the stored list. */
const updateGallery = asyncHandler(async (req, res) => {
  const item = await updateGalleryRecord(req.params.id, req.body || {});
  const [presented] = await presentMany([item]);
  res.json({ success: true, item: presented, data: presented });
});

router.patch('/:id', requireAuth, updateGallery);
router.put('/:id', requireAuth, updateGallery);

router.post(
  '/:id/images',
  requireAuth,
  asyncHandler(async (req, res) => {
    const gallery = await prisma.gallery.findFirst({
      where: { id: req.params.id },
    });
    if (!gallery) throw new AppError('Not found', 404);
    const img = req.body;
    const image = await prisma.galleryImage.create({
      data: {
        galleryId: gallery.id,
        url: img.url,
        publicId: img.publicId || null,
        alt: img.alt,
        caption: img.caption,
        sortOrder: img.sortOrder ?? 0,
        isPrimary: img.isPrimary ?? false,
        width: img.width,
        height: img.height,
      },
    });
    res.status(201).json({ success: true, image });
  })
);

router.delete(
  '/:id/images/:imageId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const gallery = await prisma.gallery.findFirst({
      where: { id: req.params.id },
    });
    if (!gallery) throw new AppError('Not found', 404);
    await prisma.galleryImage.deleteMany({
      where: { id: req.params.imageId, galleryId: gallery.id },
    });
    res.json({ success: true });
  })
);

router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const existing = await prisma.gallery.findFirst({
      where: { id: req.params.id },
    });
    if (!existing) throw new AppError('Not found', 404);
    await prisma.gallery.delete({ where: { id: existing.id } });
    res.json({ success: true });
  })
);

export default router;