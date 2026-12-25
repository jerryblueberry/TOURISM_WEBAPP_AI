import { describe, it, expect, vi } from 'vitest';
import {
  buildMediaWhere,
  fileStemOf,
  findMediaUsage,
  listAdminMedia,
  mediaOrderBy,
  mediaSummary,
  parsePaging,
  presentAsset,
  scopeOfFolder,
  updateMediaAlt,
} from './media.admin.js';

describe('scopeOfFolder', () => {
  it('reads the current layout', () => {
    expect(scopeOfFolder('treks/everest/gallery')).toBe('treks');
    expect(scopeOfFolder('countries')).toBe('countries');
  });
  it('understands older folder names', () => {
    expect(scopeOfFolder('Sushil_Project_country_India_gallery')).toBe('countries');
    expect(scopeOfFolder('Sushil_Project_countries')).toBe('countries');
    expect(scopeOfFolder('Sushil Project/Regions/Khumbu')).toBe('regions');
  });
  it('files unknown or empty folders under general', () => {
    expect(scopeOfFolder('')).toBe('general');
    expect(scopeOfFolder('random-thing')).toBe('general');
    expect(scopeOfFolder(null)).toBe('general');
  });
});

describe('helpers', () => {
  it('derives the file stem', () => {
    expect(fileStemOf('2026/12/abc-123.jpg')).toBe('abc-123');
    expect(fileStemOf('')).toBe('');
  });
  it('clamps paging', () => {
    expect(parsePaging({})).toEqual({ page: 1, limit: 24, skip: 0 });
    expect(parsePaging({ page: '3', limit: '500' })).toEqual({ page: 3, limit: 60, skip: 120 });
    expect(parsePaging({ page: '-4', limit: '0' }).page).toBe(1);
  });
  it('orders', () => {
    expect(mediaOrderBy('oldest')[0]).toEqual({ createdAt: 'asc' });
    expect(mediaOrderBy('largest')[0]).toEqual({ size: { sort: 'desc', nulls: 'last' } });
    expect(mediaOrderBy('bogus')[0]).toEqual({ createdAt: 'desc' });
  });
  it('presents a name, scope and document flag', () => {
    const a = presentAsset({ path: '2026/12/x.pdf', folder: 'documents', mimeType: 'application/pdf' });
    expect(a).toMatchObject({ name: 'x.pdf', scope: 'documents', isDocument: true, thumbUrl: null });
  });
});

describe('buildMediaWhere', () => {
  it('is empty with no filters', () => {
    expect(buildMediaWhere({})).toEqual({});
  });
  it('searches path, alt and folder', () => {
    const w = buildMediaWhere({ q: ' everest ' });
    expect(w.AND[0].OR).toHaveLength(3);
    expect(w.AND[0].OR[0].path.contains).toBe('everest');
  });
  it('filters by scope using the exact folders, and matches nothing when none exist', () => {
    expect(buildMediaWhere({ scope: 'treks', foldersInScope: ['treks/a'] }).AND[0]).toEqual({ folder: { in: ['treks/a'] } });
    expect(buildMediaWhere({ scope: 'treks', foldersInScope: [] }).AND[0].folder.in[0]).toBe('\u0000none');
  });
  it('filters by type and status, ignoring bad statuses', () => {
    expect(buildMediaWhere({ type: 'document' }).AND[0]).toEqual({ mimeType: 'application/pdf' });
    expect(buildMediaWhere({ status: 'FAILED' }).AND[0]).toEqual({ status: 'FAILED' });
    expect(buildMediaWhere({ status: 'nope' })).toEqual({});
  });
});

describe('db helpers', () => {
  it('lists with paging, scope lookup and presentation', async () => {
    const db = {
      mediaAsset: {
        groupBy: vi.fn().mockResolvedValue([{ folder: 'Sushil_Project_countries' }, { folder: 'treks/x' }]),
        count: vi.fn().mockResolvedValue(30),
        findMany: vi.fn().mockResolvedValue([{ id: 'a', path: '2026/12/a.jpg', folder: 'Sushil_Project_countries', mimeType: 'image/jpeg' }]),
      },
    };
    const out = await listAdminMedia({ scope: 'countries', page: '2', limit: '10', sort: 'name' }, db);
    expect(db.mediaAsset.count.mock.calls[0][0].where.AND[0]).toEqual({ folder: { in: ['Sushil_Project_countries'] } });
    expect(db.mediaAsset.findMany.mock.calls[0][0]).toMatchObject({ skip: 10, take: 10, select: { id: true, path: true, url: true } });
    expect(out).toMatchObject({ total: 30, page: 2, limit: 10 });
    expect(out.items[0]).toMatchObject({ name: 'a.jpg', scope: 'countries' });
  });

  it('ignores an unknown scope', async () => {
    const db = { mediaAsset: { groupBy: vi.fn(), count: vi.fn().mockResolvedValue(0), findMany: vi.fn().mockResolvedValue([]) } };
    await listAdminMedia({ scope: 'hacker' }, db);
    expect(db.mediaAsset.groupBy).not.toHaveBeenCalled();
    expect(db.mediaAsset.count.mock.calls[0][0]).toEqual({ where: {} });
  });

  it('summarises totals per scope', async () => {
    const db = {
      mediaAsset: {
        groupBy: vi.fn().mockResolvedValue([
          { folder: 'Sushil_Project_countries', _count: { _all: 3 }, _sum: { size: 300 } },
          { folder: 'countries/nepal', _count: { _all: 2 }, _sum: { size: 200 } },
          { folder: 'blog/x', _count: { _all: 1 }, _sum: { size: null } },
        ]),
        count: vi.fn().mockResolvedValueOnce(0).mockResolvedValueOnce(1),
      },
      companySettings: { findUnique: vi.fn().mockResolvedValue({ storageUsedBytes: 500n, storageQuotaBytes: 1000n }) },
    };
    const s = await mediaSummary(db);
    expect(s).toMatchObject({ total: 6, bytes: 500, images: 5, documents: 1, failed: 0, usedBytes: 500, quotaBytes: 1000 });
    expect(s.scopes[0]).toEqual({ scope: 'countries', count: 5, bytes: 500 });
  });

  it('updates alt text and validates it', async () => {
    const db = {
      mediaAsset: {
        findUnique: vi.fn().mockResolvedValue({ id: 'a' }),
        update: vi.fn().mockImplementation(async ({ data }) => ({ id: 'a', path: 'x/a.jpg', folder: 'general', ...data })),
      },
    };
    expect((await updateMediaAlt('a', '  Peak  ', db)).alt).toBe('Peak');
    expect((await updateMediaAlt('a', '   ', db)).alt).toBeNull();
    await expect(updateMediaAlt('a', 'x'.repeat(201), db)).rejects.toMatchObject({ status: 400 });
    db.mediaAsset.findUnique.mockResolvedValue(null);
    await expect(updateMediaAlt('zzz', 'ok', db)).rejects.toMatchObject({ status: 404 });
  });

  it('finds usage by file id across tables', async () => {
    const stem = '1fa1be2e-bc66-45bb-9c21-3e153860990a';
    const db = {
      mediaAsset: { findUnique: vi.fn().mockResolvedValue({ id: 'm', path: `2026/12/${stem}.jpg` }) },
      $queryRawUnsafe: vi.fn().mockImplementation(async (sql, pattern) => {
        if (/information_schema/.test(sql)) {
          return [
            { t: 'Country', c: 'name' },
            { t: 'Country', c: 'heroImage' },
            { t: 'GalleryImage', c: 'url' },
            { t: 'AuditLog', c: 'meta' },
          ];
        }
        expect(pattern).toBe(`%${stem}%`);
        if (sql.includes('"GalleryImage"')) return [{ id: 'g1', label: 'Nepal Gallery' }];
        return [{ id: 'c1', label: 'Nepal' }];
      }),
    };
    const out = await findMediaUsage('m', db);
    expect(out.checked).toBe(true);
    expect(out.places).toEqual([
      expect.objectContaining({ table: 'Country', label: 'Nepal', href: '/admin/countries/c1/edit' }),
      expect.objectContaining({ table: 'Gallery', label: 'Nepal Gallery', href: '/admin/gallery/g1' }),
    ]);
    // history tables are never scanned
    expect(db.$queryRawUnsafe.mock.calls.some(([sql]) => sql.includes('"AuditLog"'))).toBe(false);
  });

  it('does not guess when the file name is too short to match safely', async () => {
    const db = { mediaAsset: { findUnique: vi.fn().mockResolvedValue({ id: 'm', path: 'a/b.jpg' }) }, $queryRawUnsafe: vi.fn() };
    expect(await findMediaUsage('m', db)).toEqual({ total: 0, places: [], checked: false });
    expect(db.$queryRawUnsafe).not.toHaveBeenCalled();
  });
});
