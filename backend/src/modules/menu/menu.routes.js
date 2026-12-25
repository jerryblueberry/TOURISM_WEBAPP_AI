import { Router } from 'express';
import { prisma } from '../../lib/prisma.js';
import { asyncHandler } from '../../lib/errors.js';
import { optionalAuth, requireAuth } from '../../middleware/auth.js';
import { createCrudRouter } from '../../lib/crudFactory.js';
import { buildDestinationsMenu, buildDropdownMenu } from './menu.service.js';
import {
  createMenuItem,
  deleteMenuItem,
  ensureDefaultMenu,
  getLinksDropdown,
  getPublicHeaders,
  listMenuAdmin,
  listStylesLayout,
  menuVersion,
  reorderMenu,
  resetMenuVersionCache,
  saveStylesLayout,
  updateMenuItem,
} from './menu.admin.js';

const router = Router();

router.get(
  '/destinations',
  asyncHandler(async (req, res) => {
    const destinations = await buildDestinationsMenu();
    res.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
    res.json({ success: true, destinations });
  })
);

/**
 * Top-level navbar sections in the admin's order. Short cache: the browser keeps it for a minute and
 * shared caches for five, and the `version` lets clients drop cached dropdowns when content changed.
 */
// Brings an older database up to the default layout once per server start (idempotent, adds only what is missing)
let defaultsReady = null;
const ensureOnce = () => {
  defaultsReady ||= ensureDefaultMenu().catch((err) => {
    defaultsReady = null;
    console.error('[menu] could not ensure default sections', err);
  });
  return defaultsReady;
};

router.get(
  '/headers',
  asyncHandler(async (_req, res) => {
    await ensureOnce();
    const [headers, version] = await Promise.all([getPublicHeaders(), menuVersion()]);
    res.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
    res.json({ success: true, headers, version });
  })
);

router.get(
  '/dropdown/:type',
  asyncHandler(async (req, res) => {
    const type = String(req.params.type || '').toLowerCase();
    const links = type === 'company' || type.startsWith('custom-') ? await getLinksDropdown(type) : null;
    if (type.startsWith('custom-') && links === null) return res.status(404).json({ success: false, error: 'Menu not found' });
    const data = links ?? (await buildDropdownMenu(type));
    res.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
    res.json({ success: true, data });
  })
);

/* ---------------------------- admin: manage the menu ---------------------------- */

const changed = (res, payload = {}) => {
  resetMenuVersionCache();
  res.json({ success: true, ...payload });
};

router.get(
  '/admin/tree',
  requireAuth,
  asyncHandler(async (_req, res) => {
    res.json({ success: true, data: await listMenuAdmin() });
  })
);

router.post(
  '/admin/setup',
  requireAuth,
  asyncHandler(async (_req, res) => changed(res, { data: await ensureDefaultMenu() }))
);

router.post(
  '/admin/items',
  requireAuth,
  asyncHandler(async (req, res) => {
    const item = await createMenuItem(req.body || {});
    resetMenuVersionCache();
    res.status(201).json({ success: true, item, data: item });
  })
);

router.post(
  '/admin/reorder',
  requireAuth,
  asyncHandler(async (req, res) => changed(res, { data: await reorderMenu(req.body || {}) }))
);

router.patch(
  '/admin/items/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const item = await updateMenuItem(req.params.id, req.body || {});
    changed(res, { item, data: item });
  })
);

router.delete(
  '/admin/items/:id',
  requireAuth,
  asyncHandler(async (req, res) => changed(res, { data: await deleteMenuItem(req.params.id) }))
);

router.get(
  '/admin/styles',
  requireAuth,
  asyncHandler(async (_req, res) => {
    res.json({ success: true, data: await listStylesLayout() });
  })
);

router.put(
  '/admin/styles',
  requireAuth,
  asyncHandler(async (req, res) => changed(res, { data: await saveStylesLayout(req.body || {}) }))
);

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const items = await prisma.menuItem.findMany({
      where: { visible: true },
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
    });

    const byParent = new Map();
    for (const item of items) {
      const key = item.parentId || 'root';
      if (!byParent.has(key)) byParent.set(key, []);
      byParent.get(key).push(item);
    }

    function buildTree(parentId = null) {
      const key = parentId || 'root';
      return (byParent.get(key) || []).map((node) => ({
        ...node,
        children: buildTree(node.id),
      }));
    }

    const [destinations, travelStyles] = await Promise.all([
      buildDestinationsMenu(),
      prisma.travelStyle.findMany({
        where: { visible: true, status: 'PUBLISHED' },
        select: { id: true, name: true, slug: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    res.json({
      success: true,
      menu: buildTree(null),
      destinations: {
        countries: destinations.map(({ regions, ...c }) => c),
        regions: destinations.flatMap((c) =>
          c.regions.map((r) => ({
            id: r.id,
            name: r.name,
            slug: r.slug,
            countryId: c.id,
            image: r.image,
          }))
        ),
        treks: destinations.flatMap((c) =>
          c.regions.flatMap((r) =>
            (r.items || [])
              .filter((i) => i.type === 'trek')
              .map((i) => ({
                id: i.id,
                title: i.title,
                slug: i.slug,
                countryId: c.id,
                regionId: r.id,
                featuredImage: i.image,
              }))
          )
        ),
      },
      travelStyles,
    });
  })
);

router.use(
  '/items',
  createCrudRouter('menuItem', {
    slugField: 'slug',
    searchFields: ['title'],
    mapCreate: (body) => ({
      title: body.title,
      slug: body.slug,
      parentId: body.parentId || null,
      type: body.type,
      entityType: body.entityType,
      entityId: body.entityId,
      entityModel: body.entityModel,
      href: body.href,
      image: body.image,
      sortOrder: body.sortOrder ?? 0,
      visible: body.visible ?? true,
      settings: body.settings || {},
    }),
  })
);

export default router;
