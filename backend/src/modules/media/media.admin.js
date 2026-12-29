import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../lib/errors.js';
import { MEDIA_SCOPES } from './mediaPaths.js';

/**
 * Media library admin: search, filters, sorting, paging, storage summary, "where is this used"
 * and alt-text edits. Pure builders are exported separately so they can be tested without a database.
 */

export const MEDIA_SORTS = ['newest', 'oldest', 'largest', 'smallest', 'name'];
export const MEDIA_STATUSES = ['PENDING', 'PROCESSING', 'READY', 'FAILED'];

const ALIASES = {
  country: 'countries',
  region: 'regions',
  tour: 'tours',
  trek: 'treks',
  travelinfo: 'travel-info',
  travel: 'travel-info',
  styles: 'styles',
  travelstyle: 'styles',
  style: 'styles',
  blogs: 'blog',
  pdf: 'documents',
  docs: 'documents',
};

/**
 * Top-level area a file belongs to. Understands the current layout (`treks/everest/gallery`) and
 * the older names the admin used (`Sushil_Project_country_India_gallery` → countries).
 */
export function scopeOfFolder(folder) {
  const cleaned = String(folder || '')
    .toLowerCase()
    .replace(/^\s*sushil[\s_-]*project[\s_/\\-]*/, '')
    .trim();
  const first = cleaned.split(/[\s_/\\-]+/).filter(Boolean)[0] || 'general';
  const scope = ALIASES[first] || first;
  return MEDIA_SCOPES.includes(scope) ? scope : 'general';
}

export const fileNameOf = (path) => String(path || '').split('/').pop() || '';

/** The id part of the file name (uuid without extension): stable across resized / converted copies. */
export const fileStemOf = (path) => fileNameOf(path).replace(/\.[a-z0-9]+$/i, '');

export function parsePaging(query = {}, defaultLimit = 24) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(60, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export function mediaOrderBy(sort) {
  switch (sort) {
    case 'oldest':
      return [{ createdAt: 'asc' }, { id: 'asc' }];
    case 'largest':
      return [{ size: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }];
    case 'smallest':
      return [{ size: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }];
    case 'name':
      return [{ path: 'asc' }, { id: 'asc' }];
    default:
      return [{ createdAt: 'desc' }, { id: 'desc' }];
  }
}

/**
 * `foldersInScope`: exact folder values that belong to the chosen scope. They are looked up first
 * because older uploads used folder names the current layout would not match with `startsWith`.
 */
export function buildMediaWhere({ q, scope, type, status, foldersInScope } = {}) {
  const and = [];
  const term = String(q || '').trim().slice(0, 100);
  if (term) {
    and.push({
      OR: [
        { path: { contains: term, mode: 'insensitive' } },
        { alt: { contains: term, mode: 'insensitive' } },
        { folder: { contains: term, mode: 'insensitive' } },
      ],
    });
  }
  if (scope) and.push({ folder: { in: foldersInScope && foldersInScope.length ? foldersInScope : ['\u0000none'] } });
  if (type === 'image') and.push({ OR: [{ mimeType: null }, { NOT: { mimeType: 'application/pdf' } }] });
  if (type === 'document') and.push({ mimeType: 'application/pdf' });
  if (MEDIA_STATUSES.includes(status)) and.push({ status });
  return and.length ? { AND: and } : {};
}

const LIST_FIELDS = {
  id: true,
  path: true,
  url: true,
  alt: true,
  size: true,
  width: true,
  height: true,
  mimeType: true,
  folder: true,
  status: true,
  blurHash: true,
  createdAt: true,
};

/** Adds the fields the screens need (display name, scope) without touching the stored row. */
export function presentAsset(asset) {
  const isDocument = asset.mimeType === 'application/pdf';
  return {
    ...asset,
    name: fileNameOf(asset.path) || fileNameOf(asset.url),
    scope: scopeOfFolder(asset.folder),
    isDocument,
    thumbUrl: isDocument ? null : asset.thumbUrl || null,
  };
}

async function foldersForScope(scope, db) {
  const rows = await db.mediaAsset.groupBy({ by: ['folder'] });
  return rows.map((r) => r.folder).filter((f) => scopeOfFolder(f) === scope);
}

export async function listAdminMedia(query = {}, db = prisma) {
  const { page, limit, skip } = parsePaging(query);
  const scope = MEDIA_SCOPES.includes(query.scope) ? query.scope : '';
  const foldersInScope = scope ? await foldersForScope(scope, db) : undefined;
  const where = buildMediaWhere({ q: query.q, scope, type: query.type, status: query.status, foldersInScope });
  const [total, items] = await Promise.all([
    db.mediaAsset.count({ where }),
    db.mediaAsset.findMany({ where, orderBy: mediaOrderBy(query.sort), skip, take: limit, select: LIST_FIELDS }),
  ]);
  return { items: items.map(presentAsset), total, page, limit };
}

export async function mediaSummary(db = prisma) {
  const [folders, failed, company] = await Promise.all([
    db.mediaAsset.groupBy({ by: ['folder'], _count: { _all: true }, _sum: { size: true } }),
    db.mediaAsset.count({ where: { status: 'FAILED' } }),
    db.companySettings.findUnique({ where: { id: 'company' } }).catch(() => null),
  ]);
  const scopes = {};
  let total = 0;
  let bytes = 0;
  for (const row of folders) {
    const scope = scopeOfFolder(row.folder);
    const count = row._count?._all || 0;
    const size = Number(row._sum?.size || 0);
    scopes[scope] = scopes[scope] || { scope, count: 0, bytes: 0 };
    scopes[scope].count += count;
    scopes[scope].bytes += size;
    total += count;
    bytes += size;
  }
  const documents = await db.mediaAsset.count({ where: { mimeType: 'application/pdf' } });
  return {
    total,
    bytes,
    images: total - documents,
    documents,
    failed,
    usedBytes: Number(company?.storageUsedBytes || bytes),
    quotaBytes: Number(company?.storageQuotaBytes || 0),
    scopes: Object.values(scopes).sort((a, b) => b.count - a.count),
  };
}

export async function updateMediaAlt(id, alt, db = prisma) {
  const text = String(alt ?? '').trim();
  if (text.length > 200) throw new AppError('Keep the description under 200 characters', 400, { fields: { alt: 'Too long' } });
  const existing = await db.mediaAsset.findUnique({ where: { id } });
  if (!existing) throw new AppError('Media not found', 404);
  const updated = await db.mediaAsset.update({ where: { id }, data: { alt: text || null } });
  return presentAsset(updated);
}

/* ---------- "Where is this used?" ---------- */

/** Tables that only record history or activity, never content shown to visitors. */
const SKIP_TABLES = new Set(['MediaAsset', 'AuditLog', 'ContentRevision', 'ChatLog', 'ChatMessage', 'ChatSession', 'ChatFeedback', 'KnowledgeChunk', 'ContentTranslation']);

/** Friendly names and admin links for the tables that hold images. Anything else is reported by table. */
export const USAGE_TARGETS = {
  Country: { label: 'Country', href: (id) => `/admin/countries/${id}/edit` },
  Region: { label: 'Region', href: (id) => `/admin/regions/${id}/edit` },
  Trek: { label: 'Trek', href: (id) => `/admin/treks/${id}/edit` },
  Tour: { label: 'Tour', href: (id) => `/admin/tours/${id}/edit` },
  TravelInfo: { label: 'Travel guide', href: (id) => `/admin/travel-info/${id}/edit` },
  TravelStyle: { label: 'Travel style', href: (id) => `/admin/styles/${id}/edit` },
  Blog: { label: 'Blog post', href: (id) => `/admin/blog/${id}/edit` },
  GearItem: { label: 'Gear item', href: (id) => `/admin/gear/${id}/edit` },
  Gallery: { label: 'Gallery', href: (id) => `/admin/gallery/${id}` },
  CompanySettings: { label: 'Site settings', href: () => '/admin/theme' },
  MenuItem: { label: 'Menu', href: () => '/admin/menu' },
};

let textColumns = null;
async function loadTextColumns(db) {
  if (textColumns) return textColumns;
  const rows = await db.$queryRawUnsafe(
    `select table_name as t, column_name as c from information_schema.columns
     where table_schema = 'public' and data_type in ('text','jsonb','json','character varying','ARRAY')`
  );
  const byTable = new Map();
  for (const { t, c } of rows) {
    if (SKIP_TABLES.has(t)) continue;
    if (!byTable.has(t)) byTable.set(t, []);
    byTable.get(t).push(c);
  }
  textColumns = byTable;
  return byTable;
}

const quote = (name) => `"${String(name).replace(/"/g, '""')}"`;

/**
 * Finds every record whose text or JSON mentions this file. Matching on the file id (not the whole
 * URL) means it still works when the site moves domain or the same file is stored with another host.
 */
export async function findMediaUsage(id, db = prisma) {
  const asset = await db.mediaAsset.findUnique({ where: { id } });
  if (!asset) throw new AppError('Media not found', 404);
  const stem = fileStemOf(asset.path || asset.url);
  if (stem.length < 12) return { total: 0, places: [], checked: false };

  const tables = await loadTextColumns(db);
  const pattern = `%${stem.replace(/[%_\\]/g, '\\$&')}%`;
  const places = [];

  await Promise.all(
    [...tables.entries()].map(async ([table, columns]) => {
      const cond = columns.map((c) => `${quote(c)}::text LIKE $1`).join(' OR ');
      const isImageTable = table === 'GalleryImage';
      const sql = isImageTable
        ? `select g."id" as id, g."title" as label from "GalleryImage" i join "Gallery" g on g."id" = i."galleryId" where ${columns.map((c) => `i.${quote(c)}::text LIKE $1`).join(' OR ')} limit 5`
        : `select t."id"::text as id, coalesce(to_jsonb(t)->>'title', to_jsonb(t)->>'name', to_jsonb(t)->>'slug', to_jsonb(t)->>'label') as label from ${quote(table)} t where ${cond.replace(/"([^"]+)"::text/g, 't."$1"::text')} limit 5`;
      try {
        const rows = await db.$queryRawUnsafe(sql, pattern);
        const target = USAGE_TARGETS[isImageTable ? 'Gallery' : table];
        for (const row of rows) {
          places.push({
            table: isImageTable ? 'Gallery' : table,
            type: target?.label || table,
            id: row.id,
            label: row.label || target?.label || table,
            href: target ? target.href(row.id) : null,
          });
        }
      } catch {
        // A table without an `id` column or an odd type is simply skipped; usage is best-effort.
      }
    })
  );

  const seen = new Set();
  const unique = places.filter((p) => {
    const key = `${p.table}:${p.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return { total: unique.length, places: unique, checked: true };
}
