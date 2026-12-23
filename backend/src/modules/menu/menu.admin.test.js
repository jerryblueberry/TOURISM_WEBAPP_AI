import { describe, it, expect, vi } from 'vitest';
import {
  buildTree,
  categoryRank,
  cleanHref,
  createMenuItem,
  deleteMenuItem,
  ensureDefaultMenu,
  getLinksDropdown,
  getPublicHeaders,
  linksToDropdown,
  parseMenuItemInput,
  reorderMenu,
  saveStylesLayout,
  slugify,
  updateMenuItem,
} from './menu.admin.js';

const row = (o) => ({ id: 'x', parentId: null, type: 'link', title: 'T', slug: 't', href: '/t', sortOrder: 1, visible: true, settings: {}, createdAt: new Date(0), ...o });

describe('cleanHref', () => {
  it('accepts internal paths and https links only', () => {
    expect(cleanHref('/about')).toBe('/about');
    expect(cleanHref(' https://example.com/x ')).toBe('https://example.com/x');
    expect(cleanHref('')).toBe('');
    expect(cleanHref('javascript:alert(1)')).toBeNull();
    expect(cleanHref('//evil.com')).toBeNull();
    expect(cleanHref('about')).toBeNull();
  });
});

describe('buildTree', () => {
  it('nests children and orders each level', () => {
    const t = buildTree([row({ id: 'b', sortOrder: 2 }), row({ id: 'a', sortOrder: 1 }), row({ id: 'c', parentId: 'a', sortOrder: 2 }), row({ id: 'd', parentId: 'a', sortOrder: 1 })]);
    expect(t.map((n) => n.id)).toEqual(['a', 'b']);
    expect(t[0].children.map((n) => n.id)).toEqual(['d', 'c']);
  });
});

describe('parseMenuItemInput', () => {
  it('creates a custom link', () => {
    const d = parseMenuItemInput({ title: ' Press ', href: '/press', type: 'link', settings: { icon: 'Mail' } });
    expect(d).toMatchObject({ title: 'Press', href: '/press', type: 'link', parentId: null, slug: 'press' });
    expect(d.settings.icon).toBe('Mail');
  });
  it('requires a destination for links and a valid href', () => {
    expect(() => parseMenuItemInput({ title: 'X', type: 'link' })).toThrow(/highlighted/);
    try {
      parseMenuItemInput({ title: 'X', type: 'link', href: 'javascript:x' });
    } catch (e) {
      expect(e.details.fields.href).toBeTruthy();
    }
  });
  it('lets a dropdown exist without its own address and gives it a unique slug', () => {
    const d = parseMenuItemInput({ title: 'About', type: 'dropdown' }, { siblingSlugs: ['more'] });
    expect(d.type).toBe('dropdown');
    expect(d.slug).toBe('about-2'); // "about" is reserved for the built-in section
    expect(parseMenuItemInput({ title: 'More', type: 'dropdown' }, { siblingSlugs: ['more'] }).slug).toBe('more-2');
  });
  it('rejects unknown root types and unsafe parents', () => {
    expect(() => parseMenuItemInput({ title: 'X', type: 'destinations', href: '/x' })).toThrow();
    expect(() => parseMenuItemInput({ title: 'X', href: '/x' }, { parent: row({ type: 'styles' }) })).toThrow();
  });
  it('shapes a child link with group, description and French text', () => {
    const d = parseMenuItemInput({ title: 'Team', href: '/about/team', settings: { description: 'Meet us', group: 'Company', titleFr: 'Équipe', openInNewTab: true } }, { parent: row({ id: 'p', type: 'company' }) });
    expect(d).toMatchObject({ parentId: 'p', type: 'link' });
    expect(d.settings).toMatchObject({ description: 'Meet us', group: 'Company', titleFr: 'Équipe', openInNewTab: true });
  });
  it('only lets built-in sections change name, visibility and icon', () => {
    const existing = row({ type: 'styles', href: '/styles', settings: { builtin: true } });
    const d = parseMenuItemInput({ title: 'Styles!', href: '/hacked', visible: false, icon: 'Star' }, { existing });
    expect(d.title).toBe('Styles!');
    expect(d.href).toBeUndefined();
    expect(d.visible).toBe(false);
    expect(d.settings.builtin).toBe(true);
  });
  it('keeps existing settings when updating one field', () => {
    const d = parseMenuItemInput({ settings: { description: 'New' } }, { existing: row({ parentId: 'p', settings: { group: 'G', icon: 'Mail' } }) });
    expect(d.settings).toMatchObject({ group: 'G', icon: 'Mail', description: 'New' });
  });
  it('rejects unknown icons', () => {
    expect(() => parseMenuItemInput({ title: 'X', href: '/x', settings: { icon: 'Rocket' } })).toThrow();
  });
});

describe('slugify', () => {
  it('makes url-safe slugs', () => expect(slugify('Légal & Terms!')).toBe('legal-terms'));
});

describe('ensureDefaultMenu', () => {
  it('adds only what is missing and marks existing rows as built in', async () => {
    const existing = [row({ id: 'd', type: 'destinations', slug: 'destinations' }), row({ id: 'c', type: 'company', slug: 'about' })];
    const created = [];
    const db = {
      menuItem: {
        findMany: vi.fn().mockImplementation(async ({ where }) => (where.type === 'company' ? [existing[1]] : existing)),
        create: vi.fn().mockImplementation(async ({ data }) => {
          created.push(data.slug);
          return data;
        }),
        update: vi.fn().mockResolvedValue({}),
        count: vi.fn().mockResolvedValue(0),
        createMany: vi.fn().mockResolvedValue({}),
      },
    };
    const out = await ensureDefaultMenu(db);
    expect(created).toEqual(['styles', 'travel-info', 'blog', 'gallery', 'contact']);
    expect(db.menuItem.update).toHaveBeenCalledTimes(2);
    expect(db.menuItem.createMany.mock.calls[0][0].data).toHaveLength(4);
    expect(out.created).toContain('about-links');
  });
});

describe('create / update / delete / reorder', () => {
  it('enforces the section limit and creates at the end', async () => {
    const db = {
      menuItem: {
        count: vi.fn().mockResolvedValue(12),
      },
    };
    await expect(createMenuItem({ title: 'X', href: '/x' }, db)).rejects.toMatchObject({ status: 400 });
    db.menuItem.count.mockResolvedValue(3);
    db.menuItem.findMany = vi.fn().mockResolvedValue([{ slug: 'about' }]);
    db.menuItem.findFirst = vi.fn().mockResolvedValue({ sortOrder: 7 });
    db.menuItem.create = vi.fn().mockImplementation(async ({ data }) => data);
    const made = await createMenuItem({ title: 'Press', href: '/press' }, db);
    expect(made.sortOrder).toBe(8);
  });
  it('404s unknown items and refuses to delete built-ins', async () => {
    const db = { menuItem: { findUnique: vi.fn().mockResolvedValue(null) } };
    await expect(updateMenuItem('q', { title: 'x' }, db)).rejects.toMatchObject({ status: 404 });
    db.menuItem.findUnique.mockResolvedValue(row({ settings: { builtin: true } }));
    await expect(deleteMenuItem('q', db)).rejects.toMatchObject({ status: 400 });
  });
  it('deletes a custom dropdown together with its links', async () => {
    const db = {
      menuItem: {
        findUnique: vi.fn().mockResolvedValue(row({ id: 'd', type: 'dropdown' })),
        deleteMany: vi.fn().mockResolvedValue({ count: 3 }),
        delete: vi.fn().mockResolvedValue({}),
      },
    };
    expect(await deleteMenuItem('d', db)).toEqual({ removed: 4 });
  });
  it('reorders siblings and rejects stale or duplicate lists', async () => {
    const updates = [];
    const db = {
      menuItem: {
        findMany: vi.fn().mockResolvedValue([{ id: 'a' }, { id: 'b' }, { id: 'c' }]),
        update: vi.fn().mockImplementation(async (a) => updates.push([a.where.id, a.data.sortOrder])),
      },
    };
    await reorderMenu({ ids: ['c', 'a', 'b'] }, db);
    expect(updates).toEqual([['c', 1], ['a', 2], ['b', 3]]);
    await expect(reorderMenu({ ids: ['a', 'b'] }, db)).rejects.toMatchObject({ status: 409 });
    await expect(reorderMenu({ ids: ['a', 'a', 'b'] }, db)).rejects.toMatchObject({ status: 400 });
    await expect(reorderMenu({ ids: [] }, db)).rejects.toMatchObject({ status: 400 });
  });
});

describe('public payloads', () => {
  const rows = [
    row({ id: 'dest', type: 'destinations', title: 'Destinations', slug: 'destinations', sortOrder: 1, settings: { titleFr: 'Destinations' } }),
    row({ id: 'abt', type: 'company', title: 'About', slug: 'about', sortOrder: 2 }),
    row({ id: 'k1', parentId: 'abt', title: 'Team', href: '/about/team', sortOrder: 1, settings: { group: 'Company', description: 'Meet us' } }),
    row({ id: 'more', type: 'dropdown', title: 'More', slug: 'more', href: null, sortOrder: 3 }),
    row({ id: 'm1', parentId: 'more', title: 'Press', href: '/press', sortOrder: 1 }),
    row({ id: 'g', type: 'link', title: 'Gallery', slug: 'gallery', href: '/gallery', sortOrder: 4 }),
    row({ id: 'empty', type: 'dropdown', title: 'Empty', slug: 'empty', href: null, sortOrder: 5 }),
    row({ id: 'bad', type: 'link', title: 'No address', slug: 'bad', href: null, sortOrder: 6 }),
  ];
  const db = { menuItem: { findMany: vi.fn().mockResolvedValue(rows), count: vi.fn().mockResolvedValue(1), findFirst: vi.fn() } };

  it('lists visible headers with the right shape', async () => {
    const h = await getPublicHeaders(db);
    expect(h.map((x) => [x.title, x.type, x.hasSubMenu])).toEqual([
      ['Destinations', 'destinations', true],
      ['About', 'company', true],
      ['More', 'custom-more', true],
      ['Gallery', 'link', false],
    ]);
    expect(h[3].href).toBe('/gallery');
    expect(h[0].titleFr).toBe('Destinations');
  });

  it('groups links into dropdown columns in the admin order and skips hidden ones', () => {
    const out = linksToDropdown([
      row({ title: 'A', href: '/a', settings: { group: 'One' } }),
      row({ title: 'Hidden', href: '/h', visible: false }),
      row({ title: 'B', href: '/b', settings: { group: 'Two', titleFr: 'Bé' } }),
      row({ title: 'C', href: '/c', settings: { group: 'One' } }),
    ]);
    expect(out.map((g) => [g.category, g.items.map((i) => i.title)])).toEqual([['One', ['A', 'C']], ['Two', ['B']]]);
    expect(out[1].items[0].i18n.fr.title).toBe('Bé');
  });

  it('serves the built-in About links when that menu was never set up, and 404s unknown custom menus', async () => {
    const empty = { menuItem: { findFirst: vi.fn().mockResolvedValue(null), findMany: vi.fn().mockResolvedValue([]) } };
    const about = await getLinksDropdown('company', empty);
    expect(about[0].items).toHaveLength(4);
    expect(await getLinksDropdown('custom-nope', empty)).toBeNull();
  });
});

describe('styles layout', () => {
  it('ranks categories by the admin order, then the default order', () => {
    const rank = categoryRank(['Cultural']);
    expect(rank('Cultural')).toBeLessThan(rank('Adventure'));
    expect(rank('Adventure')).toBeLessThan(rank('Comfort'));
  });

  it('renumbers positions per category and keeps unrelated settings', async () => {
    const styles = [
      { id: 's1', name: 'One', settings: { icon: 'Mountain', category: 'Adventure', order: 9 } },
      { id: 's2', name: 'Two', settings: { icon: 'Star' } },
      { id: 's3', name: 'Three', settings: {} },
    ];
    const writes = [];
    const tx = {
      travelStyle: { update: vi.fn().mockImplementation(async (a) => writes.push(a)) },
      menuItem: { findFirst: vi.fn().mockResolvedValue({ id: 'root', settings: { builtin: true } }), update: vi.fn().mockResolvedValue({}), create: vi.fn() },
    };
    const db = { ...tx, travelStyle: { ...tx.travelStyle, findMany: vi.fn().mockResolvedValue(styles) }, $transaction: (fn) => fn(tx) };
    await saveStylesLayout(
      {
        categoryOrder: ['Cultural', 'adventure'],
        styles: [
          { id: 's2', category: 'Cultural', showInMenu: true },
          { id: 's1', category: 'Adventure', showInMenu: false, featured: true },
          { id: 's3', category: 'Adventure', showInMenu: true },
        ],
      },
      db
    );
    expect(writes[0].data.settings).toMatchObject({ icon: 'Star', category: 'Cultural', order: 1, showInMenu: true });
    expect(writes[1].data.settings).toMatchObject({ icon: 'Mountain', category: 'Adventure', order: 1, showInMenu: false, featured: true });
    expect(writes[2].data.settings).toMatchObject({ category: 'Adventure', order: 2 });
    expect(tx.menuItem.update.mock.calls[0][0].data.settings.categoryOrder).toEqual(['Cultural', 'Adventure']);
  });

  it('rejects unknown categories, duplicates and stale ids', async () => {
    const db = { travelStyle: { findMany: vi.fn().mockResolvedValue([{ id: 's1', name: 'One', settings: {} }]) } };
    await expect(saveStylesLayout({ categoryOrder: ['Nope'], styles: [{ id: 's1', category: 'Adventure' }] }, db)).rejects.toMatchObject({ status: 400 });
    await expect(saveStylesLayout({ styles: [{ id: 's1', category: 'Adventure' }, { id: 's1', category: 'Adventure' }] }, db)).rejects.toMatchObject({ status: 400 });
    await expect(saveStylesLayout({ styles: [{ id: 's1', category: 'Adventure' }, { id: 'gone', category: 'Adventure' }] }, db)).rejects.toMatchObject({ status: 409 });
    await expect(saveStylesLayout({ styles: [{ id: 's1', category: 'Bogus' }] }, { travelStyle: { findMany: vi.fn().mockResolvedValue([{ id: 's1', name: 'One', settings: {} }]) } })).rejects.toMatchObject({ status: 400 });
  });
});
