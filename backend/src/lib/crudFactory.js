import { Router } from 'express';
import { prisma } from './prisma.js';
import { AppError, asyncHandler } from './errors.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import { toCard } from './cardView.js';
import { adminOptionSelect, isOptionView, toOptionRow } from './adminList.js';

/**
 * Creates CRUD routes for a Prisma model (single-company).
 * Public GET lists filter visible=true unless ?admin=true with auth.
 */
export function createCrudRouter(modelName, options = {}) {
  const {
    slugField = 'slug',
    searchFields = ['name', 'title'],
    include = undefined,
    // Lighter `include` for the admin list (`?admin=true`): lists rarely need every child row
    adminListInclude = undefined,
    // Lighter `include` for the admin edit form (`?admin=true&view=form`)
    adminFormInclude = undefined,
    // Prisma `select` for the admin edit form. Prefer this over `adminFormInclude` when the form does not need counts.
    adminFormSelect = undefined,
    // Optional reshape after `mapItem`, so the edit screen does not download a second copy of the same fields
    adminFormMap = undefined,
    // Row shape for the admin list: tables and pickers get only the fields they show (see adminList.js)
    adminListMap = undefined,
    // Prisma `select` for the admin list, so the database does not read itineraries, galleries and long copy
    adminListSelect = undefined,
    // Optional extra fields for the admin list after the slim `select` (for example one JSON key)
    adminListHydrate = undefined,
    // Prisma `include`/`omit` for `?view=card`, so heavy child rows and columns are not even read
    cardQuery = undefined,
    // Optional mapper for `?view=card`. Defaults to the trek/country card shape.
    cardMap = undefined,
    // Cache-Control for public reads. Admin reads stay uncached.
    publicCache = undefined,
    // Allowed `?sort=` keys -> column, e.g. { title: 'title', price: 'priceFrom' } (with `?dir=asc|desc`)
    sortable = {},
    mapCreate = (body) => body,
    mapUpdate = (body) => body,
    mapItem = (item) => item,
    publicSelect = undefined,
    // Optional async hooks for rules that need the database (existence checks, delete guards…)
    // Extra list filters: { queryKey: (value) => prismaWhereFragment }. Applied for public and admin lists.
    queryFilters = {},
    // Prisma orderBy for lists (default: most recently updated first)
    orderBy = { updatedAt: 'desc' },
    // Where-fragment for `?featured=true` (models that keep the flag in a JSON bucket override it)
    featuredWhere = { featured: true },
    beforeSave = undefined, // (data, existing, req) => void | throws AppError; may mutate `data`
    beforeDelete = undefined, // (existing, req) => void | throws AppError
    afterDelete = undefined, // (existing) => void (best effort, errors are logged not thrown)
    afterSave = undefined, // (item, existing) => void (best effort, runs after create/update; errors are logged not thrown)
  } = options;

  const router = Router();
  const runAfterSave = async (item, existing) => {
    if (!afterSave) return;
    try {
      await afterSave(item, existing);
    } catch (err) {
      console.error(`[crud:${modelName}] afterSave failed`, err);
    }
  };
  /** Map Prisma rows + add legacy Mongo aliases (`_id`, `data`) for older admin UI. */
  const present = (item) => {
    if (item == null) return item;
    const mapped = mapItem(item);
    if (!mapped || typeof mapped !== 'object') return mapped;
    if (mapped.id != null && mapped._id == null) return { ...mapped, _id: mapped.id };
    return mapped;
  };
  const listPayload = (rows, total, page, limit) => {
    const list = rows.map(present);
    const pages = Math.max(1, Math.ceil(total / limit) || 1);
    return {
      success: true,
      items: list,
      data: list,
      total,
      page,
      limit,
      pages,
      hasNextPage: page < pages,
      hasPrevPage: page > 1,
    };
  };
  const itemPayload = (row, status = 200) => {
    const payload = present(row);
    return { status, body: { success: true, item: payload, data: payload } };
  };

  router.get(
    '/',
    optionalAuth,
    asyncHandler(async (req, res) => {
      const adminView = req.query.admin === 'true' && req.admin;
      const where = {
        ...(adminView ? {} : { visible: true, status: 'PUBLISHED' }),
        // Soft-deleted treks never appear in public lists
        ...(modelName === 'trek' ? { deletedAt: null } : {}),
        ...(req.query.countryId ? { countryId: String(req.query.countryId) } : {}),
        ...(req.query.regionId ? { regionId: String(req.query.regionId) } : {}),
        ...(req.query.featured === 'true' ? featuredWhere : {}),
        // Admin-only list filters (the public site only ever sees published + visible rows)
        ...(adminView && ['PUBLISHED', 'DRAFT', 'ARCHIVED', 'SCHEDULED'].includes(String(req.query.status).toUpperCase())
          ? { status: String(req.query.status).toUpperCase() }
          : {}),
        ...(adminView && req.query.visible === 'true' ? { visible: true } : {}),
        ...(adminView && req.query.visible === 'false' ? { visible: false } : {}),
        ...Object.assign(
          {},
          ...Object.entries(queryFilters).map(([key, build]) =>
            req.query[key] !== undefined && req.query[key] !== '' ? build(String(req.query[key])) : {}
          )
        ),
        ...(req.query.q
          ? {
              OR: searchFields.map((f) => ({
                [f]: { contains: String(req.query.q), mode: 'insensitive' },
              })),
            }
          : {}),
      };

      const requestedPage = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));

      const sortColumn = sortable[String(req.query.sort)];
      const sortedBy = sortColumn
        ? [{ [sortColumn]: String(req.query.dir).toLowerCase() === 'desc' ? 'desc' : 'asc' }, { id: 'asc' }]
        : orderBy;

      const cardView = req.query.view === 'card' && !adminView;
      const optionView = adminView && isOptionView(req);
      // `select` and `include` cannot be combined. Admin lists and pickers read only the columns they show.
      const adminSelect = optionView ? adminOptionSelect(modelName) : adminView ? adminListSelect : undefined;
      const listArgs = {
        where,
        ...(adminSelect
          ? { select: adminSelect }
          : { include: adminView && adminListInclude ? adminListInclude : include }),
        ...(cardView ? cardQuery : {}),
        orderBy: sortedBy,
        take: limit,
        ...(publicSelect && !adminView ? { select: publicSelect } : {}),
      };

      const [firstItems, total] = await Promise.all([
        prisma[modelName].findMany({
          ...listArgs,
          skip: (requestedPage - 1) * limit,
        }),
        prisma[modelName].count({ where }),
      ]);
      const pages = Math.max(1, Math.ceil(total / limit) || 1);
      const page = total === 0 ? 1 : Math.min(requestedPage, pages);
      let items = page === requestedPage
        ? firstItems
        : await prisma[modelName].findMany({
            ...listArgs,
            skip: (page - 1) * limit,
          });
      if (adminView && !optionView && adminListHydrate) items = await adminListHydrate(items);

      if (optionView) {
        const list = items.map(toOptionRow);
        return res.json({
          success: true,
          items: list,
          data: list,
          total,
          page,
          limit,
          pages,
          hasNextPage: page < pages,
          hasPrevPage: page > 1,
        });
      }

      const payload = listPayload(items, total, page, limit);
      if (cardView) {
        payload.items = payload.items.map(cardMap || toCard);
        delete payload.data; // the same list again, only kept for older admin screens
      } else if (adminView && adminListMap) {
        payload.items = payload.items.map(adminListMap);
        delete payload.data; // admin tables read `items`; sending the same rows again doubles the response
      }
      if (!adminView && publicCache) res.set('Cache-Control', publicCache);
      res.json(payload);
    })
  );

  router.get(
    '/:idOrSlug',
    optionalAuth,
    asyncHandler(async (req, res) => {
      const key = req.params.idOrSlug;
      const adminView = req.query.admin === 'true' && req.admin;
      const formView = adminView && req.query.view === 'form' && (adminFormInclude || adminFormSelect);
      const item = await prisma[modelName].findFirst({
        where: {
          OR: [{ id: key }, ...(slugField ? [{ [slugField]: key }] : [])],
          // Drafts and archived items must not be reachable by guessing the slug
          ...(adminView ? {} : { visible: true, status: 'PUBLISHED' }),
          ...(modelName === 'trek' && !adminView ? { deletedAt: null } : {}),
        },
        ...(formView && adminFormSelect
          ? { select: adminFormSelect }
          : { include: formView ? adminFormInclude : include }),
      });
      if (!item) throw new AppError('Not found', 404);
      if (!adminView && publicCache) res.set('Cache-Control', publicCache);
      if (formView) {
        const mapped = present(item);
        const data = adminFormMap ? adminFormMap(mapped) : mapped;
        // The edit form reads `data`. Repeating the document as `item` doubles the download.
        return res.json({ success: true, data });
      }
      const { body } = itemPayload(item);
      res.json(body);
    })
  );

  router.post(
    '/',
    requireAuth,
    asyncHandler(async (req, res) => {
      const data = mapCreate({ ...req.body }, null);
      // Strip legacy multi-tenant field if clients still send it
      delete data.tenantId;
      if (beforeSave) await beforeSave(data, null, req);
      const item = await prisma[modelName].create({ data, include });
      await runAfterSave(item, null);
      const { status, body } = itemPayload(item, 201);
      res.status(status).json(body);
    })
  );

  router.patch(
    '/:id',
    requireAuth,
    asyncHandler(async (req, res) => {
      const existing = await prisma[modelName].findFirst({
        where: { id: req.params.id },
      });
      if (!existing) throw new AppError('Not found', 404);
      const data = mapUpdate({ ...req.body, content: req.body.content ?? existing.content }, existing);
      delete data.tenantId;
      delete data.id;
      if (beforeSave) await beforeSave(data, existing, req);
      const item = await prisma[modelName].update({
        where: { id: existing.id },
        data,
        include,
      });
      await runAfterSave(item, existing);
      const { body } = itemPayload(item);
      res.json(body);
    })
  );

  router.put(
    '/:id',
    requireAuth,
    asyncHandler(async (req, res) => {
      const existing = await prisma[modelName].findFirst({
        where: { id: req.params.id },
      });
      if (!existing) throw new AppError('Not found', 404);
      const data = mapUpdate({ ...req.body, content: req.body.content ?? existing.content }, existing);
      delete data.tenantId;
      delete data.id;
      if (beforeSave) await beforeSave(data, existing, req);
      const item = await prisma[modelName].update({
        where: { id: existing.id },
        data,
        include,
      });
      await runAfterSave(item, existing);
      const { body } = itemPayload(item);
      res.json(body);
    })
  );

  router.delete(
    '/:id',
    requireAuth,
    asyncHandler(async (req, res) => {
      const existing = await prisma[modelName].findFirst({
        where: { id: req.params.id },
      });
      if (!existing) throw new AppError('Not found', 404);
      if (beforeDelete) await beforeDelete(existing, req);
      await prisma[modelName].delete({ where: { id: existing.id } });
      if (afterDelete) {
        try {
          await afterDelete(existing);
        } catch (err) {
          console.error(`[crud:${modelName}] afterDelete failed`, err);
        }
      }
      res.json({ success: true });
    })
  );

  return router;
}
