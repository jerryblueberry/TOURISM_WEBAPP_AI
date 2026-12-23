import { describe, expect, it, vi } from 'vitest';
import {
  buildGalleryWhere,
  cleanImages,
  createGallery,
  flattenGallery,
  galleryOrderBy,
  gallerySummary,
  listAdminGalleries,
  parseGalleryInput,
  parsePaging,
  updateGallery,
} from './gallery.admin.js';

const fieldsOf = (fn) => {
  try {
    fn();
  } catch (e) {
    return e.details?.fields;
  }
  return null;
};

describe('buildGalleryWhere', () => {
  it('is empty with no filters', () => {
    expect(buildGalleryWhere({})).toEqual({});
  });

  it('searches the title and the description, case-insensitively on the title', () => {
    const where = buildGalleryWhere({ q: ' everest ' });
    expect(where.AND[0].OR[0]).toEqual({ title: { contains: 'everest', mode: 'insensitive' } });
    expect(where.AND[0].OR[1]).toEqual({ settings: { path: ['description'], string_contains: 'everest' } });
  });

  it('accepts only known types, statuses and categories', () => {
    expect(buildGalleryWhere({ entityType: 'trek', status: 'draft', visible: 'false' })).toEqual({ entityType: 'trek', status: 'DRAFT', visible: false });
    expect(buildGalleryWhere({ entityType: 'DROP', status: 'nope', category: 'x' })).toEqual({});
    expect(buildGalleryWhere({ category: 'culture' }).AND).toEqual([{ settings: { path: ['category'], equals: 'culture' } }]);
  });

  it('filters featured and empty galleries', () => {
    expect(buildGalleryWhere({ featured: 'true' }).AND).toEqual([{ settings: { path: ['featured'], equals: true } }]);
    expect(buildGalleryWhere({ hasImages: 'false' }).images).toEqual({ none: {} });
  });
});

describe('sorting and paging', () => {
  it('defaults to recently updated and keeps a title tie-break', () => {
    expect(galleryOrderBy('bogus')).toEqual([{ updatedAt: 'desc' }, { title: 'asc' }]);
    expect(galleryOrderBy('title')).toEqual([{ title: 'asc' }]);
    expect(galleryOrderBy('images', 'asc')).toEqual([{ images: { _count: 'asc' } }, { title: 'asc' }]);
  });

  it('clamps page and limit', () => {
    expect(parsePaging({})).toEqual({ page: 1, limit: 12, skip: 0 });
    expect(parsePaging({ page: '3', limit: '10' })).toEqual({ page: 3, limit: 10, skip: 20 });
    expect(parsePaging({ page: '-4', limit: '9999' })).toEqual({ page: 1, limit: 100, skip: 0 });
  });
});

describe('cleanImages', () => {
  it('drops rows without a url, keeps order and marks exactly one cover', () => {
    const rows = cleanImages([{ url: '' }, { url: '/a.jpg' }, { url: 'https://x.com/b.jpg', isPrimary: true, alt: ' B ' }, { url: '/c.jpg', isPrimary: true }]);
    expect(rows.map((r) => r.url)).toEqual(['/a.jpg', 'https://x.com/b.jpg', '/c.jpg']);
    expect(rows.map((r) => r.sortOrder)).toEqual([0, 1, 2]);
    expect(rows.map((r) => r.isPrimary)).toEqual([false, true, false]);
    expect(rows[1].alt).toBe('B');
  });

  it('makes the first image the cover when none is flagged', () => {
    expect(cleanImages([{ url: '/a.jpg' }, { url: '/b.jpg' }]).map((r) => r.isPrimary)).toEqual([true, false]);
  });

  it('rejects links that are not http(s) or site paths', () => {
    const fields = {};
    cleanImages([{ url: 'javascript:alert(1)' }], fields);
    expect(fields['images.0.url']).toBeTruthy();
  });
});

describe('parseGalleryInput', () => {
  it('requires a title and, for non-main galleries, the item it belongs to', () => {
    expect(fieldsOf(() => parseGalleryInput({}, { create: true }))).toHaveProperty('title');
    expect(fieldsOf(() => parseGalleryInput({ title: 'X', entityType: 'trek' }, { create: true }))).toHaveProperty('entityId');
    expect(fieldsOf(() => parseGalleryInput({ title: 'X', entityType: 'planet' }, { create: true }))).toHaveProperty('entityType');
  });

  it('creates with defaults and forces entityId=main for the general gallery', () => {
    const { data } = parseGalleryInput({ title: ' Highlights ' }, { create: true });
    expect(data).toMatchObject({ title: 'Highlights', entityType: 'main', entityId: 'main', status: 'PUBLISHED', visible: true });
    expect(data.settings).toMatchObject({ layout: 'grid', category: 'gallery', featured: false, maxImages: 50 });
  });

  it('folds legacy top-level description/category/featured/order into settings', () => {
    const { data } = parseGalleryInput({ title: 'X', description: 'Peaks', category: 'landscape', featured: true, order: '3' }, { create: true });
    expect(data.settings).toMatchObject({ description: 'Peaks', category: 'landscape', featured: true, order: 3 });
  });

  it('a partial update keeps the stored settings and unknown keys', () => {
    const existing = { entityType: 'main', entityId: 'main', settings: { layout: 'masonry', custom: 1, featured: false } };
    const { data, images } = parseGalleryInput({ settings: { featured: true } }, { existing });
    expect(data.settings).toEqual({ layout: 'masonry', custom: 1, featured: true });
    expect(data.title).toBeUndefined();
    expect(images).toBeUndefined();
  });

  it('validates layout, category and max images', () => {
    expect(fieldsOf(() => parseGalleryInput({ title: 'X', settings: { layout: 'spiral' } }, { create: true }))).toHaveProperty('settings.layout');
    expect(fieldsOf(() => parseGalleryInput({ title: 'X', category: 'nope' }, { create: true }))).toHaveProperty('settings.category');
    expect(fieldsOf(() => parseGalleryInput({ title: 'X', settings: { maxImages: 0 } }, { create: true }))).toHaveProperty('settings.maxImages');
  });

  it('rejects more images than the gallery allows', () => {
    const images = Array.from({ length: 3 }, (_, i) => ({ url: `/${i}.jpg` }));
    expect(fieldsOf(() => parseGalleryInput({ title: 'X', settings: { maxImages: 2 }, images }, { create: true }))).toHaveProperty('images');
  });

  it('maps legacy status words', () => {
    expect(parseGalleryInput({ status: 'active' }, { existing: { settings: {} } }).data.status).toBe('PUBLISHED');
    expect(parseGalleryInput({ status: 'inactive' }, { existing: { settings: {} } }).data.status).toBe('DRAFT');
  });

  it('keeps the stored entity when only the type is resent unchanged', () => {
    const existing = { entityType: 'trek', entityId: 't1', settings: {} };
    expect(parseGalleryInput({ entityType: 'trek' }, { existing }).data).toMatchObject({ entityType: 'trek', entityId: 't1' });
  });
});

describe('flattenGallery', () => {
  it('mirrors settings to the top level with defaults', () => {
    expect(flattenGallery({ id: 'g1', settings: { category: 'hero', featured: true } })).toMatchObject({ _id: 'g1', category: 'hero', featured: true, description: '', order: 0 });
    expect(flattenGallery(null)).toBeNull();
  });
});

describe('database helpers', () => {
  it('lists light rows by default and full images for an entity lookup', async () => {
    const db = { gallery: { findMany: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(0) } };
    await listAdminGalleries({ page: '2', limit: '5' }, db);
    expect(db.gallery.findMany.mock.calls[0][0]).toMatchObject({ skip: 5, take: 5 });
    expect(db.gallery.findMany.mock.calls[0][0].include.images).toMatchObject({ take: 1 });
    await listAdminGalleries({ entityType: 'trek', entityId: 't1' }, db);
    expect(db.gallery.findMany.mock.calls[1][0].include.images).toEqual({ orderBy: { sortOrder: 'asc' } });
  });

  it('summarises counts', async () => {
    const count = vi.fn().mockResolvedValue(2);
    const db = { gallery: { count, groupBy: vi.fn().mockResolvedValue([{ entityType: 'trek', _count: { _all: 2 } }]) }, galleryImage: { count: vi.fn().mockResolvedValue(9) } };
    expect(await gallerySummary(db)).toMatchObject({ total: 2, photos: 9, byType: { trek: 2 } });
  });

  it('create checks the linked item exists', async () => {
    const db = { trek: { findUnique: vi.fn().mockResolvedValue(null) }, gallery: { create: vi.fn() } };
    await expect(createGallery({ title: 'X', entityType: 'trek', entityId: 'gone' }, db)).rejects.toMatchObject({ status: 400 });
    expect(db.gallery.create).not.toHaveBeenCalled();
  });

  it('update replaces images inside a transaction and 404s on a missing gallery', async () => {
    const tx = {
      galleryImage: { deleteMany: vi.fn(), createMany: vi.fn() },
      gallery: { update: vi.fn().mockResolvedValue({ id: 'g1', images: [] }) },
    };
    const db = { gallery: { findFirst: vi.fn().mockResolvedValue({ id: 'g1', entityType: 'main', entityId: 'main', settings: {} }) }, $transaction: (fn) => fn(tx) };
    await updateGallery('g1', { images: [{ url: '/a.jpg' }] }, db);
    expect(tx.galleryImage.deleteMany).toHaveBeenCalledWith({ where: { galleryId: 'g1' } });
    expect(tx.galleryImage.createMany.mock.calls[0][0].data[0]).toMatchObject({ galleryId: 'g1', url: '/a.jpg', isPrimary: true });

    const none = { gallery: { findFirst: vi.fn().mockResolvedValue(null) } };
    await expect(updateGallery('x', {}, none)).rejects.toMatchObject({ status: 404 });
  });
});
