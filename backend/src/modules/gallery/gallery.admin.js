import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../lib/errors.js';

/**
 * Gallery admin: filtered / sorted / paginated list, summary counts and validated writes.
 * Search, filters and paging all run in the database; the browser never filters a full list.
 *
 * Display options live in the `settings` JSON column so the schema stays small:
 *   settings = { layout, showCaptions, showThumbnails, autoPlay, maxImages,
 *                description, category, featured, order }
 * Older clients send description / category / featured / order at the top level; those are folded into
 * `settings` here, and `flattenGallery` mirrors them back out so every reader sees both shapes.
 */

export const GALLERY_ENTITY_TYPES = ['main', 'country', 'region', 'trek', 'tour', 'travelStyle', 'travelInfo', 'blog'];
export const GALLERY_STATUSES = ['DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED'];
export const GALLERY_LAYOUTS = ['grid', 'masonry', 'carousel', 'slider'];
export const GALLERY_CATEGORIES = ['gallery', 'hero', 'itinerary', 'accommodation', 'landscape', 'people', 'culture', 'wildlife', 'other'];
export const MAX_IMAGES_PER_GALLERY = 200;

export const ENTITY_LABELS = {
  main: 'General',
  country: 'Country',
  region: 'Region',
  trek: 'Trek',
  tour: 'Tour',
  travelStyle: 'Travel style',
  travelInfo: 'Travel guide',
  blog: 'Blog',
};

const MAX_LIMIT = 100;
const one = (v) => (Array.isArray(v) ? v[0] : v);

export const DEFAULT_SETTINGS = {
  layout: 'grid',
  showCaptions: true,
  showThumbnails: true,
  autoPlay: false,
  maxImages: 50,
  description: '',
  category: 'gallery',
  featured: false,
  order: 0,
};

/* --------------------------------- reading --------------------------------- */

export function normalizeStatus(value) {
  if (value === undefined || value === null || value === '') return undefined;
  const v = String(value).toUpperCase();
  if (v === 'ACTIVE') return 'PUBLISHED';
  if (v === 'INACTIVE') return 'DRAFT';
  return GALLERY_STATUSES.includes(v) ? v : undefined;
}

/** Query string -> Prisma `where` for the admin list. */
export function buildGalleryWhere(query = {}) {
  const and = [];
  const where = {};

  const q = String(one(query.q ?? query.search) ?? '').trim().slice(0, 100);
  if (q) {
    and.push({
      OR: [
        { title: { contains: q, mode: 'insensitive' } },
        { settings: { path: ['description'], string_contains: q } },
      ],
    });
  }

  const entityType = String(one(query.entityType) ?? '');
  if (GALLERY_ENTITY_TYPES.includes(entityType)) where.entityType = entityType;
  if (one(query.entityId)) where.entityId = String(one(query.entityId));

  const status = normalizeStatus(one(query.status));
  if (status) where.status = status;

  if (one(query.visible) === 'true') where.visible = true;
  if (one(query.visible) === 'false') where.visible = false;

  const category = String(one(query.category) ?? '');
  if (GALLERY_CATEGORIES.includes(category)) and.push({ settings: { path: ['category'], equals: category } });

  if (one(query.featured) === 'true') and.push({ settings: { path: ['featured'], equals: true } });

  if (one(query.hasImages) === 'true') where.images = { some: {} };
  if (one(query.hasImages) === 'false') where.images = { none: {} };

  if (and.length) where.AND = and;
  return where;
}

/** `?sort=` keys -> Prisma orderBy. Ties fall back to the title so paging is stable. */
const SORTS = {
  updated: (dir) => [{ updatedAt: dir }, { title: 'asc' }],
  created: (dir) => [{ createdAt: dir }, { title: 'asc' }],
  title: (dir) => [{ title: dir }],
  images: (dir) => [{ images: { _count: dir } }, { title: 'asc' }],
};

export function galleryOrderBy(sort, dir) {
  const make = SORTS[sort] || SORTS.updated;
  const fallback = sort === 'title' ? 'asc' : 'desc';
  const d = String(dir).toLowerCase();
  return make(d === 'asc' || d === 'desc' ? d : fallback);
}

export function parsePaging(query = {}, defaultLimit = 12) {
  const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(one(query.limit), 10) || defaultLimit));
  const page = Math.max(1, parseInt(one(query.page), 10) || 1);
  return { page, limit, skip: (page - 1) * limit };
}

export function settingsOf(gallery) {
  const s = gallery?.settings && typeof gallery.settings === 'object' && !Array.isArray(gallery.settings) ? gallery.settings : {};
  return { ...DEFAULT_SETTINGS, ...s };
}

/** Adds the top-level mirrors of the settings that older readers look for. */
export function flattenGallery(g) {
  if (!g) return g;
  const s = settingsOf(g);
  return { ...g, _id: g.id, description: s.description, category: s.category, featured: Boolean(s.featured), order: Number(s.order) || 0 };
}

/**
 * Admin list. Returns light rows (cover image + image count) so a page of galleries does not ship every
 * photo; pass `images=full` (or filter by entityId) to get the whole image list.
 */
export async function listAdminGalleries(query = {}, db = prisma) {
  const where = buildGalleryWhere(query);
  const { page, limit, skip } = parsePaging(query);
  const full = one(query.images) === 'full' || Boolean(one(query.entityId));
  const [items, total] = await Promise.all([
    db.gallery.findMany({
      where,
      orderBy: galleryOrderBy(one(query.sort), one(query.dir)),
      skip,
      take: limit,
      include: {
        _count: { select: { images: true } },
        images: full
          ? { orderBy: { sortOrder: 'asc' } }
          : { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
      },
    }),
    db.gallery.count({ where }),
  ]);
  return { items, total, page, limit };
}

export async function gallerySummary(db = prisma) {
  const [total, published, hidden, draft, featured, empty, photos, byType] = await Promise.all([
    db.gallery.count(),
    db.gallery.count({ where: { status: 'PUBLISHED', visible: true } }),
    db.gallery.count({ where: { visible: false } }),
    db.gallery.count({ where: { status: { not: 'PUBLISHED' } } }),
    db.gallery.count({ where: { settings: { path: ['featured'], equals: true } } }),
    db.gallery.count({ where: { images: { none: {} } } }),
    db.galleryImage.count(),
    db.gallery.groupBy({ by: ['entityType'], _count: { _all: true } }),
  ]);
  return {
    total,
    published,
    hidden,
    draft,
    featured,
    empty,
    photos,
    byType: Object.fromEntries(byType.map((r) => [r.entityType, r._count._all])),
  };
}

/* -------------------------------- validation -------------------------------- */

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const bool = (v) => v === true || v === 'true' || v === 1 || v === '1';
const isLink = (v) => {
  if (/^\/[^\s]*$/.test(v)) return true;
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

/** Cleans image rows and drops anything without a usable URL. Order in the array is the display order. */
export function cleanImages(images, fields = {}) {
  const rows = [];
  (Array.isArray(images) ? images : []).forEach((img, i) => {
    if (!img || !img.url) return;
    const url = String(img.url).trim();
    if (!isLink(url)) {
      fields[`images.${i}.url`] = 'Image link must start with http(s):// or /';
      return;
    }
    const width = Number(img.width);
    const height = Number(img.height);
    rows.push({
      url,
      publicId: img.publicId ? String(img.publicId) : null,
      alt: str(img.alt, 200) || null,
      caption: str(img.caption, 300) || null,
      sortOrder: rows.length,
      isPrimary: Boolean(img.isPrimary),
      width: Number.isFinite(width) && width > 0 ? Math.round(width) : null,
      height: Number.isFinite(height) && height > 0 ? Math.round(height) : null,
    });
  });
  // Exactly one cover: the first image flagged primary, else the first image.
  if (rows.length) {
    const cover = Math.max(0, rows.findIndex((r) => r.isPrimary));
    rows.forEach((r, i) => {
      r.isPrimary = i === cover;
    });
  }
  return rows;
}

/**
 * Validates the fields present in `body` (all required ones when creating) and returns
 * `{ data, images }` ready for Prisma (`images` is undefined when the body did not send any).
 * Throws `AppError(400, { fields })` with a message per field.
 */
export function parseGalleryInput(body = {}, { create = false, existing = null } = {}) {
  const data = {};
  const fields = {};
  const fail = (key, message) => {
    fields[key] = message;
  };

  if (create || has(body, 'title')) {
    const title = str(body.title, 120);
    if (!title) fail('title', 'Enter a gallery title');
    else data.title = title;
  }

  if (create || has(body, 'entityType') || has(body, 'entityId')) {
    const entityType = has(body, 'entityType') ? String(body.entityType) : existing?.entityType || 'main';
    if (!GALLERY_ENTITY_TYPES.includes(entityType)) {
      fail('entityType', 'Choose what this gallery belongs to');
    } else {
      data.entityType = entityType;
      const given = str(body.entityId, 80);
      if (entityType === 'main') {
        data.entityId = 'main';
      } else if (given) {
        data.entityId = given;
      } else if (existing && existing.entityType === entityType) {
        data.entityId = existing.entityId;
      } else {
        fail('entityId', `Select the ${ENTITY_LABELS[entityType].toLowerCase()} this gallery belongs to`);
      }
    }
  }

  if (has(body, 'status')) {
    const status = normalizeStatus(body.status);
    if (!status) fail('status', 'Choose a valid status');
    else data.status = status;
  } else if (create) {
    data.status = 'PUBLISHED';
  }

  if (has(body, 'visible')) data.visible = bool(body.visible);
  else if (create) data.visible = true;

  // Settings: merge over the stored ones so a partial update (e.g. just `featured`) keeps the rest.
  const incoming = {};
  if (body.settings && typeof body.settings === 'object' && !Array.isArray(body.settings)) Object.assign(incoming, body.settings);
  for (const key of ['description', 'category', 'featured', 'order']) if (has(body, key)) incoming[key] = body[key];

  if (create || Object.keys(incoming).length) {
    const next = { ...(existing?.settings && typeof existing.settings === 'object' ? existing.settings : {}) };
    for (const [key, value] of Object.entries(incoming)) {
      if (value === undefined) continue;
      switch (key) {
        case 'layout':
          if (!GALLERY_LAYOUTS.includes(value)) fail('settings.layout', 'Choose a valid layout');
          else next.layout = value;
          break;
        case 'category':
          if (!GALLERY_CATEGORIES.includes(value)) fail('settings.category', 'Choose a valid category');
          else next.category = value;
          break;
        case 'description':
          next.description = str(value, 500);
          break;
        case 'maxImages': {
          const n = Math.round(Number(value));
          if (!Number.isFinite(n) || n < 1 || n > MAX_IMAGES_PER_GALLERY) fail('settings.maxImages', `Use a number from 1 to ${MAX_IMAGES_PER_GALLERY}`);
          else next.maxImages = n;
          break;
        }
        case 'order': {
          const n = Math.round(Number(value));
          if (!Number.isFinite(n) || n < 0 || n > 9999) fail('settings.order', 'Use a number from 0 to 9999');
          else next.order = n;
          break;
        }
        case 'featured':
        case 'showCaptions':
        case 'showThumbnails':
        case 'autoPlay':
          next[key] = bool(value);
          break;
        default:
          // Unknown keys written by older screens are preserved untouched.
          next[key] = value;
      }
    }
    data.settings = create ? { ...DEFAULT_SETTINGS, ...next } : next;
  }

  let images;
  if (has(body, 'images') && Array.isArray(body.images)) {
    images = cleanImages(body.images, fields);
    if (images.length > MAX_IMAGES_PER_GALLERY) fail('images', `A gallery can hold up to ${MAX_IMAGES_PER_GALLERY} images`);
    const max = Number((data.settings || existing?.settings || {}).maxImages) || DEFAULT_SETTINGS.maxImages;
    if (images.length > max) fail('images', `This gallery allows ${max} images. Raise "Max images" or remove some photos.`);
  }

  if (Object.keys(fields).length) {
    const first = Object.values(fields)[0];
    throw new AppError(first, 400, { fields });
  }
  return { data, images };
}

/** Prisma delegate used to confirm the item a gallery points at actually exists. */
const ENTITY_MODELS = {
  country: 'country',
  region: 'region',
  trek: 'trek',
  tour: 'tour',
  travelStyle: 'travelStyle',
  travelInfo: 'travelInfo',
  blog: 'blog',
};

export async function assertEntityExists(entityType, entityId, db = prisma) {
  if (!entityType || entityType === 'main') return;
  const model = ENTITY_MODELS[entityType];
  if (!model || !db[model]) return;
  const found = await db[model].findUnique({ where: { id: entityId }, select: { id: true } });
  if (!found) throw new AppError(`That ${ENTITY_LABELS[entityType].toLowerCase()} no longer exists`, 400, { fields: { entityId: 'Select an existing item' } });
}

export async function createGallery(body, db = prisma) {
  const { data, images } = parseGalleryInput(body, { create: true });
  await assertEntityExists(data.entityType, data.entityId, db);
  return db.gallery.create({
    data: { ...data, images: { create: images || [] } },
    include: { images: { orderBy: { sortOrder: 'asc' } } },
  });
}

/** When `images` is sent the stored list is replaced, so removing and reordering photos persists. */
export async function updateGallery(id, body, db = prisma) {
  const existing = await db.gallery.findFirst({ where: { id } });
  if (!existing) throw new AppError('Not found', 404);
  const { data, images } = parseGalleryInput(body, { existing });
  if (data.entityType && (data.entityType !== existing.entityType || data.entityId !== existing.entityId)) {
    await assertEntityExists(data.entityType, data.entityId, db);
  }
  const run = async (tx) => {
    if (images) {
      await tx.galleryImage.deleteMany({ where: { galleryId: id } });
      if (images.length) await tx.galleryImage.createMany({ data: images.map((row) => ({ ...row, galleryId: id })) });
    }
    return tx.gallery.update({
      where: { id },
      data,
      include: { images: { orderBy: { sortOrder: 'asc' } } },
    });
  };
  return db.$transaction ? db.$transaction(run) : run(db);
}
