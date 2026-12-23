import { describe, expect, it, vi } from 'vitest';
import {
  buildGearWhere,
  createGear,
  gearOrderBy,
  gearSummary,
  listAdminGear,
  LOW_STOCK_AT,
  parseGearInput,
  parsePaging,
  removeGear,
  updateGear,
} from './gear.admin.js';

describe('buildGearWhere', () => {
  it('is empty with no filters', () => {
    expect(buildGearWhere({})).toEqual({});
  });

  it('searches title, slug and description case-insensitively', () => {
    const where = buildGearWhere({ q: '  jacket ' });
    expect(where.OR).toHaveLength(3);
    expect(where.OR[0]).toEqual({ title: { contains: 'jacket', mode: 'insensitive' } });
  });

  it('accepts only known category and status values', () => {
    expect(buildGearWhere({ category: 'sleeping', status: 'draft' })).toEqual({ category: 'SLEEPING', status: 'DRAFT' });
    expect(buildGearWhere({ category: 'DROP TABLE', status: 'nope' })).toEqual({});
  });

  it('maps visibility and stock filters', () => {
    expect(buildGearWhere({ visible: 'false' })).toEqual({ visible: false });
    expect(buildGearWhere({ stock: 'out' })).toEqual({ stockQty: { lte: 0 } });
    expect(buildGearWhere({ stock: 'low' })).toEqual({ stockQty: { gt: 0, lte: LOW_STOCK_AT } });
  });
});

describe('sorting and paging', () => {
  it('falls back to catalog order and keeps a title tie-break', () => {
    expect(gearOrderBy('bogus', 'asc')).toEqual([{ sortOrder: 'asc' }, { title: 'asc' }]);
    expect(gearOrderBy('rate', 'desc')).toEqual([{ dailyRate: 'desc' }, { title: 'asc' }]);
  });

  it('clamps page and limit', () => {
    expect(parsePaging({})).toEqual({ page: 1, limit: 20, skip: 0 });
    expect(parsePaging({ page: '3', limit: '10' })).toEqual({ page: 3, limit: 10, skip: 20 });
    expect(parsePaging({ page: '-4', limit: '9999' })).toEqual({ page: 1, limit: 100, skip: 0 });
  });
});

describe('listAdminGear / gearSummary', () => {
  it('queries a page and the total with the same filter', async () => {
    const db = {
      gearItem: {
        findMany: vi.fn().mockResolvedValue([{ id: 'a' }]),
        count: vi.fn().mockResolvedValue(41),
      },
    };
    const out = await listAdminGear({ category: 'CLOTHING', page: '2', limit: '10', sort: 'stock', dir: 'desc' }, db);
    expect(out).toEqual({ items: [{ id: 'a' }], total: 41, page: 2, limit: 10 });
    const args = db.gearItem.findMany.mock.calls[0][0];
    expect(args).toMatchObject({ where: { category: 'CLOTHING' }, skip: 10, take: 10 });
    expect(args.orderBy[0]).toEqual({ stockQty: 'desc' });
    expect(db.gearItem.count).toHaveBeenCalledWith({ where: { category: 'CLOTHING' } });
  });

  it('builds the summary', async () => {
    const count = vi
      .fn()
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(7)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(3);
    const db = { gearItem: { count, groupBy: vi.fn().mockResolvedValue([{ category: 'CLOTHING', _count: { _all: 4 } }]) } };
    expect(await gearSummary(db)).toEqual({
      total: 10,
      published: 7,
      hidden: 2,
      draft: 1,
      outOfStock: 1,
      lowStock: 3,
      byCategory: { CLOTHING: 4 },
    });
  });
});

describe('parseGearInput', () => {
  it('fills defaults and a slug when creating', () => {
    const data = parseGearInput({ title: 'Down jacket', dailyRate: '3' }, { create: true });
    expect(data).toMatchObject({
      title: 'Down jacket',
      slug: 'down-jacket',
      category: 'ACCESSORY',
      dailyRate: 3,
      currency: 'USD',
      status: 'PUBLISHED',
      visible: true,
    });
  });

  it('only returns the fields that were sent on a partial update', () => {
    expect(parseGearInput({ visible: false })).toEqual({ visible: false });
    expect(parseGearInput({ stockQty: '5' })).toEqual({ stockQty: 5 });
  });

  it('reports every bad field', () => {
    try {
      parseGearInput({ title: '', dailyRate: -2, stockQty: 1.5, category: 'X', imageUrl: 'javascript:alert(1)' }, { create: true });
      throw new Error('should have thrown');
    } catch (err) {
      expect(err.status).toBe(400);
      expect(Object.keys(err.details.fields).sort()).toEqual(['category', 'dailyRate', 'imageUrl', 'stockQty', 'title']);
    }
  });

  it('normalises sizes from a comma string', () => {
    expect(parseGearInput({ sizes: 'S, M, M , L,' }).sizes).toEqual(['S', 'M', 'L']);
  });
});

describe('create / update / remove', () => {
  it('rejects a duplicate slug with a 409', async () => {
    const db = { gearItem: { findFirst: vi.fn().mockResolvedValue({ title: 'Other' }), create: vi.fn() } };
    await expect(createGear({ title: 'Down jacket', dailyRate: 3 }, db)).rejects.toMatchObject({ status: 409 });
    expect(db.gearItem.create).not.toHaveBeenCalled();
  });

  it('updates only the sent fields', async () => {
    const db = {
      gearItem: {
        findUnique: vi.fn().mockResolvedValue({ id: 'g1' }),
        update: vi.fn().mockResolvedValue({ id: 'g1', visible: false }),
      },
    };
    await updateGear('g1', { visible: false }, db);
    expect(db.gearItem.update).toHaveBeenCalledWith({ where: { id: 'g1' }, data: { visible: false } });
  });

  it('archives items that have rental history and deletes the rest', async () => {
    const mk = (used) => ({
      gearItem: { findUnique: vi.fn().mockResolvedValue({ id: 'g1' }), update: vi.fn(), delete: vi.fn() },
      rentalLine: { count: vi.fn().mockResolvedValue(used) },
    });
    const used = mk(2);
    expect(await removeGear('g1', used)).toEqual({ archived: true });
    expect(used.gearItem.update).toHaveBeenCalledWith({ where: { id: 'g1' }, data: { visible: false, status: 'ARCHIVED' } });
    const unused = mk(0);
    expect(await removeGear('g1', unused)).toEqual({ archived: false });
    expect(unused.gearItem.delete).toHaveBeenCalled();
  });
});
