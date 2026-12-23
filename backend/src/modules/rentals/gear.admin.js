import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../lib/errors.js';
import { slugify } from './availability.js';

/**
 * Admin side of the gear catalog: filtered / sorted / paginated list, summary counts,
 * and validated create / partial update. Everything the Gear catalog page needs is filtered in
 * the database, never in the browser.
 */

export const GEAR_CATEGORIES = ['CLOTHING', 'SLEEPING', 'FOOTWEAR', 'TREKKING', 'CLIMBING', 'ACCESSORY'];
export const GEAR_STATUSES = ['DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED'];
export const GEAR_CURRENCIES = ['USD', 'EUR', 'GBP', 'NPR'];
/** An item with this many units or fewer in stock is flagged "low stock". */
export const LOW_STOCK_AT = 3;

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_LIMIT = 100;

/** `?sort=` keys -> Prisma orderBy. Ties always fall back to title so paging is stable. */
const SORTS = {
  order: (dir) => [{ sortOrder: dir }, { title: 'asc' }],
  title: (dir) => [{ title: dir }],
  rate: (dir) => [{ dailyRate: dir }, { title: 'asc' }],
  stock: (dir) => [{ stockQty: dir }, { title: 'asc' }],
  updated: (dir) => [{ updatedAt: dir }, { title: 'asc' }],
};

export function gearOrderBy(sort, dir) {
  const make = SORTS[sort] || SORTS.order;
  return make(String(dir).toLowerCase() === 'desc' ? 'desc' : 'asc');
}

const one = (v) => (Array.isArray(v) ? v[0] : v);

/** Query string -> Prisma `where` for the admin list. */
export function buildGearWhere(query = {}) {
  const where = {};
  const q = String(one(query.q) ?? '').trim().slice(0, 100);
  if (q) {
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { slug: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
    ];
  }
  const category = String(one(query.category) ?? '').toUpperCase();
  if (GEAR_CATEGORIES.includes(category)) where.category = category;

  const status = String(one(query.status) ?? '').toUpperCase();
  if (GEAR_STATUSES.includes(status)) where.status = status;

  if (one(query.visible) === 'true') where.visible = true;
  if (one(query.visible) === 'false') where.visible = false;

  const stock = String(one(query.stock) ?? '');
  if (stock === 'out') where.stockQty = { lte: 0 };
  if (stock === 'low') where.stockQty = { gt: 0, lte: LOW_STOCK_AT };
  return where;
}

export function parsePaging(query = {}) {
  const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(one(query.limit), 10) || 20));
  const page = Math.max(1, parseInt(one(query.page), 10) || 1);
  return { page, limit, skip: (page - 1) * limit };
}

export async function listAdminGear(query = {}, db = prisma) {
  const where = buildGearWhere(query);
  const { page, limit, skip } = parsePaging(query);
  const [items, total] = await Promise.all([
    db.gearItem.findMany({
      where,
      orderBy: gearOrderBy(one(query.sort), one(query.dir)),
      skip,
      take: limit,
      // How many rental lines use the item: decides between delete and archive
      include: { _count: { select: { lines: true } } },
    }),
    db.gearItem.count({ where }),
  ]);
  return { items, total, page, limit };
}

export async function gearSummary(db = prisma) {
  const [total, published, hidden, draft, out, low, byCategory] = await Promise.all([
    db.gearItem.count(),
    db.gearItem.count({ where: { status: 'PUBLISHED', visible: true } }),
    db.gearItem.count({ where: { visible: false } }),
    db.gearItem.count({ where: { status: 'DRAFT' } }),
    db.gearItem.count({ where: { stockQty: { lte: 0 } } }),
    db.gearItem.count({ where: { stockQty: { gt: 0, lte: LOW_STOCK_AT } } }),
    db.gearItem.groupBy({ by: ['category'], _count: { _all: true } }),
  ]);
  return {
    total,
    published,
    hidden,
    draft,
    outOfStock: out,
    lowStock: low,
    byCategory: Object.fromEntries(byCategory.map((c) => [c.category, c._count._all])),
  };
}

/* ------------------------------- validation ------------------------------- */

const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const isLink = (v) => {
  if (/^\/[^\s]*$/.test(v)) return true;
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};

/**
 * Validates the fields present in `body` (all of them when creating) and returns clean values for Prisma.
 * Throws `AppError(400, { fields })` with a message per field.
 */
export function parseGearInput(body = {}, { create = false } = {}) {
  const data = {};
  const fields = {};
  const fail = (key, message) => {
    fields[key] = message;
  };

  if (create || has(body, 'title')) {
    const title = str(body.title, 120);
    if (!title) fail('title', 'Enter the item name');
    else data.title = title;
  }

  if (has(body, 'slug') || (create && data.title)) {
    const raw = str(body.slug, 80).toLowerCase();
    const slug = raw || slugify(data.title || body.title);
    if (!slug) fail('slug', 'Enter a URL slug');
    else if (!SLUG_RE.test(slug)) fail('slug', 'Use lowercase letters, numbers and single hyphens only');
    else data.slug = slug;
  }

  if (has(body, 'description')) data.description = str(body.description, 5000) || null;

  if (create || has(body, 'category')) {
    const category = String(body.category || 'ACCESSORY').toUpperCase();
    if (!GEAR_CATEGORIES.includes(category)) fail('category', 'Choose a category from the list');
    else data.category = category;
  }

  if (has(body, 'sizes')) {
    const list = Array.isArray(body.sizes) ? body.sizes : String(body.sizes ?? '').split(',');
    const sizes = [...new Set(list.map((s) => str(s, 20)).filter(Boolean))];
    if (sizes.length > 20) fail('sizes', 'Add at most 20 sizes');
    else data.sizes = sizes;
  }

  const number = (key, label, { lo, hi, whole = false, required = false }) => {
    if (!create && !has(body, key)) return;
    const raw = body[key];
    if (raw === '' || raw === null || raw === undefined) {
      if (required) fail(key, `Enter the ${label}`);
      else if (has(body, key)) data[key] = 0;
      return;
    }
    const n = Number(raw);
    if (!Number.isFinite(n) || n < lo || n > hi || (whole && !Number.isInteger(n))) {
      fail(key, `${label[0].toUpperCase()}${label.slice(1)} must be ${whole ? 'a whole number' : 'a number'} between ${lo} and ${hi}`);
    } else data[key] = n;
  };
  number('dailyRate', 'daily rate', { lo: 0, hi: 100000, required: true });
  number('deposit', 'deposit', { lo: 0, hi: 1000000 });
  number('stockQty', 'stock', { lo: 0, hi: 10000, whole: true });
  number('sortOrder', 'sort order', { lo: -9999, hi: 9999, whole: true });

  if (create || has(body, 'currency')) {
    const currency = String(body.currency || 'USD').toUpperCase();
    if (!GEAR_CURRENCIES.includes(currency)) fail('currency', 'Choose USD, EUR, GBP or NPR');
    else data.currency = currency;
  }

  if (create || has(body, 'status')) {
    const status = String(body.status || 'PUBLISHED').toUpperCase();
    if (!GEAR_STATUSES.includes(status)) fail('status', 'Choose Published, Draft, Scheduled or Archived');
    else data.status = status;
  }

  if (has(body, 'visible')) data.visible = body.visible === true || body.visible === 'true';
  else if (create) data.visible = true;

  if (has(body, 'imageUrl')) {
    const url = str(body.imageUrl, 2000);
    if (url && !isLink(url)) fail('imageUrl', 'Use an uploaded image or a full link starting with http:// or https://');
    else data.imageUrl = url || null;
  }

  if (Object.keys(fields).length) {
    const first = Object.values(fields)[0];
    throw new AppError(first, 400, { fields });
  }
  return data;
}

/** Friendly 409 instead of a database error when another item already uses the slug. */
async function assertSlugFree(slug, ignoreId, db) {
  const clash = await db.gearItem.findFirst({
    where: { slug, ...(ignoreId ? { NOT: { id: ignoreId } } : {}) },
    select: { title: true },
  });
  if (clash) throw new AppError(`The URL slug "${slug}" is already used by "${clash.title}".`, 409, { fields: { slug: 'This URL slug is already in use' } });
}

export async function createGear(body, db = prisma) {
  const data = parseGearInput(body, { create: true });
  await assertSlugFree(data.slug, null, db);
  return db.gearItem.create({ data });
}

/** Partial update: only the fields sent change (a visibility switch never touches the price). */
export async function updateGear(id, body, db = prisma) {
  const existing = await db.gearItem.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new AppError('Gear item not found', 404);
  const data = parseGearInput(body, { create: false });
  if (data.slug) await assertSlugFree(data.slug, id, db);
  if (!Object.keys(data).length) throw new AppError('Nothing to update', 400);
  return db.gearItem.update({ where: { id }, data });
}

/** Deletes an item, or archives it when rental requests still point at it. Returns `{ archived }`. */
export async function removeGear(id, db = prisma) {
  const existing = await db.gearItem.findUnique({ where: { id }, select: { id: true } });
  if (!existing) throw new AppError('Gear item not found', 404);
  const used = await db.rentalLine.count({ where: { gearId: id } });
  if (used) {
    await db.gearItem.update({ where: { id }, data: { visible: false, status: 'ARCHIVED' } });
    return { archived: true };
  }
  await db.gearItem.delete({ where: { id } });
  return { archived: false };
}
