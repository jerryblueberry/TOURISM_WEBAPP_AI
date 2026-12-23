import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../lib/errors.js';
import { canonicalCategory, STYLE_CATEGORIES } from '../travelStyles/travelStyle.mapper.js';

/**
 * Website menu: what the public navbar shows, in what order, and where each header leads.
 *
 * The navbar is a list of top-level "sections" stored as root MenuItem rows:
 *
 *   destinations / styles / travel-info   built in. Their dropdown is filled automatically from
 *                                         countries & regions & treks, travel styles and travel guides.
 *   company                               built in "About" dropdown made of editable links (child rows)
 *   link                                  a header that is just a link (Gallery, Blog, Contact …)
 *   dropdown                              a custom header with its own editable links (child rows)
 *
 * Built-in sections can be renamed, hidden and reordered but not deleted or re-pointed, so the site
 * can never lose a page by accident. `ensureDefaultMenu` brings a database up to this layout and is
 * safe to run any number of times.
 */

export const MAX_SECTIONS = 12;
export const MAX_LINKS_PER_SECTION = 30;
export const AUTO_TYPES = ['destinations', 'styles', 'travel-info'];
export const LINK_PARENT_TYPES = ['company', 'dropdown'];
export const CUSTOM_ROOT_TYPES = ['link', 'dropdown'];

/** Icons the public navbar can draw (see CompactAppealingNavbar `iconMap`). */
export const MENU_ICONS = ['MapPin', 'Phone', 'Mail', 'Users', 'BookOpen', 'Camera', 'Star', 'Clock', 'Mountain', 'TrendingUp', 'Zap', 'Shield', 'Award', 'Heart', 'Sparkles', 'Globe', 'FileText', 'Leaf', 'Compass', 'ArrowRight'];

export const DEFAULT_SECTIONS = [
  { type: 'destinations', slug: 'destinations', title: 'Destinations', href: '/destinations', sortOrder: 1, icon: 'MapPin', titleFr: 'Destinations' },
  { type: 'styles', slug: 'styles', title: 'Travel Styles', href: '/styles', sortOrder: 2, icon: 'Sparkles', titleFr: 'Styles de voyage' },
  { type: 'company', slug: 'about', title: 'About', href: '/about', sortOrder: 3, icon: 'Users', titleFr: 'À propos' },
  { type: 'travel-info', slug: 'travel-info', title: 'Travel Info', href: '/travel-info', sortOrder: 4, icon: 'Info', titleFr: 'Infos voyage' },
  { type: 'link', slug: 'blog', title: 'Blog', href: '/blog', sortOrder: 5, icon: 'BookOpen', titleFr: 'Blog' },
  { type: 'link', slug: 'gallery', title: 'Gallery', href: '/gallery', sortOrder: 6, icon: 'Camera', titleFr: 'Galerie' },
  { type: 'link', slug: 'contact', title: 'Contact Us', href: '/contact', sortOrder: 7, icon: 'Mail', titleFr: 'Contact' },
];

export const DEFAULT_ABOUT_LINKS = [
  { title: 'Our Team', href: '/about/team', description: 'Meet our expert mountain guides', icon: 'Users' },
  { title: 'Legal Documents', href: '/about/legal', description: 'Company registration & certifications', icon: 'FileText' },
  { title: 'Terms & Conditions', href: '/about/terms', description: 'Booking terms and policies', icon: 'FileText' },
  { title: 'Safety and Security', href: '/about/safety', description: 'Our commitment to your safety', icon: 'Shield' },
];

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const text = (v, max = 200) => (v == null ? '' : String(v).trim().slice(0, max));
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

export function slugify(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

/** Internal path (`/about`) or full https link. Nothing else (no javascript:, no protocol-relative). */
export function cleanHref(value) {
  const href = text(value, 300);
  if (!href) return '';
  if (/^\/(?!\/)[^\s]*$/.test(href)) return href;
  if (/^https?:\/\/[^\s]+$/i.test(href)) return href;
  return null;
}

const settingsOf = (row) => (isObj(row?.settings) ? row.settings : {});
export const isBuiltIn = (row) => Boolean(settingsOf(row).builtin);

/** Parent-child tree from flat rows, each level ordered by sortOrder then creation. */
export function buildTree(rows) {
  const order = (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
  const byParent = new Map();
  for (const r of rows) {
    const key = r.parentId || 'root';
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key).push(r);
  }
  const level = (key) => (byParent.get(key) || []).sort(order).map((r) => ({ ...r, children: level(r.id) }));
  return level('root');
}

/**
 * Validates and shapes a menu item. Returns the Prisma `data`. Throws a 400 with `details.fields`.
 * `parent` is the parent row for links; `existing` is the stored row when updating.
 */
export function parseMenuItemInput(body = {}, { existing = null, parent = null, siblingSlugs = [] } = {}) {
  const errors = {};
  const isCreate = !existing;
  const builtin = existing ? isBuiltIn(existing) : false;
  const isChild = existing ? Boolean(existing.parentId) : Boolean(parent);
  const data = {};
  const prev = settingsOf(existing);
  const settings = { ...prev };

  if (isCreate) {
    if (isChild) {
      if (!parent || !LINK_PARENT_TYPES.includes(parent.type)) errors.parentId = 'Links can only be added to the About menu or a custom dropdown';
      data.parentId = parent?.id;
      data.type = 'link';
    } else {
      const type = text(body.type, 20) || 'link';
      if (!CUSTOM_ROOT_TYPES.includes(type)) errors.type = 'Choose Link or Dropdown';
      data.type = type;
      data.parentId = null;
    }
  }
  const type = existing?.type || data.type;

  if (has(body, 'title') || isCreate) {
    const title = text(body.title, isChild ? 60 : 40);
    if (!title) errors.title = 'Enter a name';
    else data.title = title;
  }

  if (!builtin && (has(body, 'href') || isCreate)) {
    const href = cleanHref(body.href);
    if (href === null) errors.href = 'Use a page address starting with / (for example /about) or a full https:// link';
    else if (!href && (type === 'link')) errors.href = 'Enter where this link goes';
    else data.href = href || null;
  }

  if (has(body, 'visible')) data.visible = Boolean(body.visible);

  const s = isObj(body.settings) ? body.settings : body;
  const setSetting = (key, value) => {
    if (value === '' || value === undefined || value === null || value === false) delete settings[key];
    else settings[key] = value;
  };
  if (has(s, 'icon')) {
    const icon = text(s.icon, 40);
    if (icon && !MENU_ICONS.includes(icon) && icon !== 'Info') errors.icon = 'Choose an icon from the list';
    else setSetting('icon', icon);
  }
  if (has(s, 'titleFr')) setSetting('titleFr', text(s.titleFr, 60));
  if (isChild || (existing && isChild)) {
    if (has(s, 'description')) {
      const d = text(s.description, 120);
      if (text(s.description, 500).length > 120) errors.description = 'Keep the description under 120 characters';
      else setSetting('description', d);
    }
    if (has(s, 'descriptionFr')) setSetting('descriptionFr', text(s.descriptionFr, 120));
    if (has(s, 'group')) setSetting('group', text(s.group, 40));
    if (has(s, 'openInNewTab')) setSetting('openInNewTab', Boolean(s.openInNewTab));
  } else if (has(s, 'openInNewTab')) {
    setSetting('openInNewTab', Boolean(s.openInNewTab));
  }

  if (!builtin && type === 'dropdown' && isCreate) {
    // Stable id used by the public dropdown address (`custom-<slug>`)
    let base = slugify(data.title || body.title) || 'menu';
    let slug = base;
    let n = 2;
    while (siblingSlugs.includes(slug) || ['destinations', 'styles', 'about', 'travel-info'].includes(slug)) slug = `${base}-${n++}`;
    data.slug = slug;
  } else if (isCreate && !isChild) {
    data.slug = slugify(data.title || body.title) || 'link';
  }

  if (Object.keys(errors).length) throw new AppError('Please fix the highlighted fields', 400, { fields: errors });
  data.settings = settings;
  return data;
}

/* ------------------------------ database operations ------------------------------ */

const orderBy = [{ sortOrder: 'asc' }, { createdAt: 'asc' }];

/** Brings the table up to the default layout. Idempotent; never removes or overwrites admin edits. */
export async function ensureDefaultMenu(db = prisma) {
  const rows = await db.menuItem.findMany({ where: { parentId: null }, orderBy });
  const created = [];
  for (const def of DEFAULT_SECTIONS) {
    const found = rows.find((r) => (def.type === 'link' ? r.type === 'link' && r.slug === def.slug : r.type === def.type));
    if (found) {
      // Mark built in; keep the admin's title, order and visibility
      if (!isBuiltIn(found)) {
        await db.menuItem.update({ where: { id: found.id }, data: { settings: { ...settingsOf(found), builtin: true, icon: settingsOf(found).icon || def.icon, titleFr: settingsOf(found).titleFr ?? def.titleFr } } });
      }
      continue;
    }
    const row = await db.menuItem.create({
      data: { title: def.title, slug: def.slug, type: def.type, href: def.href, sortOrder: def.sortOrder, visible: true, settings: { builtin: true, icon: def.icon, titleFr: def.titleFr } },
    });
    created.push(row.slug);
  }
  const company = (await db.menuItem.findMany({ where: { parentId: null, type: 'company' } }))[0];
  if (company) {
    const kids = await db.menuItem.count({ where: { parentId: company.id } });
    if (!kids) {
      await db.menuItem.createMany({
        data: DEFAULT_ABOUT_LINKS.map((l, i) => ({
          title: l.title,
          slug: slugify(l.title),
          parentId: company.id,
          type: 'link',
          href: l.href,
          sortOrder: i + 1,
          visible: true,
          settings: { description: l.description, icon: l.icon, group: 'Company Information' },
        })),
      });
      created.push('about-links');
    }
  }
  return { created };
}

async function counts(db) {
  const [countries, regions, treks, styles, stylesInMenu, guides, guidesInMenu] = await Promise.all([
    db.country.count({ where: { visible: true } }),
    db.region.count({ where: { visible: true } }),
    db.trek.count({ where: { visible: true, deletedAt: null } }),
    db.travelStyle.count({ where: { visible: true, status: 'PUBLISHED' } }),
    db.travelStyle.findMany({ where: { visible: true, status: 'PUBLISHED' }, select: { settings: true } }),
    db.travelInfo.count({ where: { visible: true, status: 'PUBLISHED' } }),
    db.travelInfo.count({ where: { visible: true, status: 'PUBLISHED', showInMenu: true } }),
  ]);
  return {
    destinations: { countries, regions, treks },
    styles: { total: styles, inMenu: stylesInMenu.filter((s) => settingsOf(s).showInMenu !== false).length },
    'travel-info': { total: guides, inMenu: guidesInMenu },
  };
}

export async function listMenuAdmin(db = prisma) {
  const [rows, feeds] = await Promise.all([db.menuItem.findMany({ orderBy }), counts(db)]);
  const sections = buildTree(rows).map((s) => ({
    ...s,
    builtin: isBuiltIn(s),
    auto: AUTO_TYPES.includes(s.type),
    acceptsLinks: LINK_PARENT_TYPES.includes(s.type),
    feed: feeds[s.type] || null,
  }));
  const present = new Set(sections.map((s) => (s.type === 'link' ? `link:${s.slug}` : s.type)));
  const missing = DEFAULT_SECTIONS.filter((d) => !present.has(d.type === 'link' ? `link:${d.slug}` : d.type)).map((d) => d.title);
  const company = sections.find((s) => s.type === 'company');
  if (company && company.children.length === 0) missing.push('About links');
  return { sections, missingDefaults: missing, limits: { sections: MAX_SECTIONS, links: MAX_LINKS_PER_SECTION }, icons: MENU_ICONS };
}

export async function createMenuItem(body, db = prisma) {
  let parent = null;
  let siblings;
  if (body?.parentId) {
    parent = await db.menuItem.findUnique({ where: { id: String(body.parentId) } });
    if (!parent) throw new AppError('That menu section no longer exists', 400, { fields: { parentId: 'Section not found' } });
    siblings = await db.menuItem.count({ where: { parentId: parent.id } });
    if (siblings >= MAX_LINKS_PER_SECTION) throw new AppError(`A menu can hold at most ${MAX_LINKS_PER_SECTION} links`, 400);
  } else {
    siblings = await db.menuItem.count({ where: { parentId: null } });
    if (siblings >= MAX_SECTIONS) throw new AppError(`The menu can hold at most ${MAX_SECTIONS} sections`, 400);
  }
  const siblingSlugs = parent ? [] : (await db.menuItem.findMany({ where: { parentId: null }, select: { slug: true } })).map((r) => r.slug);
  const data = parseMenuItemInput(body, { parent, siblingSlugs });
  const last = await db.menuItem.findFirst({ where: { parentId: parent?.id ?? null }, orderBy: { sortOrder: 'desc' }, select: { sortOrder: true } });
  return db.menuItem.create({ data: { ...data, sortOrder: (last?.sortOrder ?? 0) + 1, visible: data.visible ?? true } });
}

export async function updateMenuItem(id, body, db = prisma) {
  const existing = await db.menuItem.findUnique({ where: { id } });
  if (!existing) throw new AppError('Menu item not found', 404);
  const data = parseMenuItemInput(body, { existing });
  return db.menuItem.update({ where: { id }, data });
}

export async function deleteMenuItem(id, db = prisma) {
  const existing = await db.menuItem.findUnique({ where: { id } });
  if (!existing) throw new AppError('Menu item not found', 404);
  if (isBuiltIn(existing)) throw new AppError('Built-in menu sections can be hidden but not deleted', 400);
  const run = async (tx) => {
    const kids = await tx.menuItem.deleteMany({ where: { parentId: id } });
    await tx.menuItem.delete({ where: { id } });
    return { removed: 1 + (kids?.count || 0) };
  };
  return db.$transaction ? db.$transaction(run) : run(db);
}

/** `ids` is the new order of ALL siblings under `parentId` (or the root when null). */
export async function reorderMenu({ parentId = null, ids } = {}, db = prisma) {
  if (!Array.isArray(ids) || !ids.length) throw new AppError('Nothing to reorder', 400);
  if (new Set(ids).size !== ids.length) throw new AppError('Duplicate items in the new order', 400);
  const siblings = await db.menuItem.findMany({ where: { parentId: parentId || null }, select: { id: true } });
  const known = new Set(siblings.map((s) => s.id));
  if (ids.length !== known.size || !ids.every((i) => known.has(i))) {
    throw new AppError('The menu changed while you were editing. Reload and try again.', 409);
  }
  const run = async (tx) => {
    for (let i = 0; i < ids.length; i++) await tx.menuItem.update({ where: { id: ids[i] }, data: { sortOrder: i + 1 } });
  };
  if (db.$transaction) await db.$transaction(run);
  else await run(db);
  return { count: ids.length };
}

/* ------------------------------ public payloads ------------------------------ */

const linkItem = (row) => {
  const s = settingsOf(row);
  return {
    title: row.title,
    href: row.href,
    description: s.description || '',
    icon: s.icon || 'ArrowRight',
    newTab: Boolean(s.openInNewTab),
    i18n: s.titleFr || s.descriptionFr ? { fr: { title: s.titleFr || '', description: s.descriptionFr || '' } } : undefined,
  };
};

/** Groups visible child links into navbar dropdown columns, keeping the admin's order. */
export function linksToDropdown(children) {
  const groups = new Map();
  for (const row of children.filter((c) => c.visible !== false && c.href)) {
    const group = settingsOf(row).group || 'Links';
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(linkItem(row));
  }
  return [...groups.entries()].map(([category, items]) => ({ category, icon: 'BookOpen', items }));
}

export async function getPublicHeaders(db = prisma) {
  const rows = await db.menuItem.findMany({ where: { visible: true }, orderBy });
  const roots = rows.filter((r) => !r.parentId);
  const kids = new Map();
  for (const r of rows.filter((r) => r.parentId)) {
    if (!kids.has(r.parentId)) kids.set(r.parentId, []);
    kids.get(r.parentId).push(r);
  }
  const headers = [];
  for (const root of roots) {
    const s = settingsOf(root);
    const base = {
      id: root.id,
      title: root.title,
      titleFr: s.titleFr || '',
      icon: s.icon || 'MapPin',
      newTab: Boolean(s.openInNewTab),
    };
    if (AUTO_TYPES.includes(root.type)) {
      headers.push({ ...base, type: root.type, href: root.type === 'travel-info' ? root.href || '/travel-info' : null, hasSubMenu: true });
    } else if (root.type === 'company') {
      const links = kids.get(root.id) || [];
      // An About menu that was never set up falls back to the built-in links
      const hasRows = links.length > 0 || (await db.menuItem.count({ where: { parentId: root.id } })) === 0;
      if (hasRows) headers.push({ ...base, type: 'company', href: null, hasSubMenu: true });
    } else if (root.type === 'dropdown') {
      const links = (kids.get(root.id) || []).filter((l) => l.href);
      if (links.length) headers.push({ ...base, type: `custom-${root.slug}`, href: null, hasSubMenu: true });
      else if (root.href) headers.push({ ...base, type: 'link', href: root.href, hasSubMenu: false });
    } else if (root.type === 'link' && root.href) {
      headers.push({ ...base, type: 'link', href: root.href, hasSubMenu: false });
    }
  }
  return headers;
}

/** Dropdown content for `company` and `custom-<slug>` sections. Returns null when the type is not a link menu. */
export async function getLinksDropdown(type, db = prisma) {
  let root;
  if (type === 'company') root = await db.menuItem.findFirst({ where: { parentId: null, type: 'company' } });
  else if (type.startsWith('custom-')) root = await db.menuItem.findFirst({ where: { parentId: null, type: 'dropdown', slug: type.slice(7) } });
  if (!root) return type === 'company' ? defaultCompanyDropdown() : null;
  if (root.visible === false) return [];
  const children = await db.menuItem.findMany({ where: { parentId: root.id }, orderBy });
  if (type === 'company' && children.length === 0) return defaultCompanyDropdown();
  return linksToDropdown(children);
}

export function defaultCompanyDropdown() {
  return [{ category: 'Company Information', icon: 'BookOpen', items: DEFAULT_ABOUT_LINKS.map((l) => ({ ...l, newTab: false })) }];
}

/** Changes whenever anything that feeds the navbar changes. Lets browsers drop their cached dropdowns. */
let versionCache = { at: 0, value: '' };
export async function menuVersion(db = prisma, now = Date.now()) {
  if (now - versionCache.at < 15000 && versionCache.value) return versionCache.value;
  const models = ['menuItem', 'travelStyle', 'travelInfo', 'country', 'region', 'trek', 'tour'];
  const stamps = await Promise.all(models.map((m) => db[m].aggregate({ _max: { updatedAt: true } }).then((r) => r._max.updatedAt?.getTime?.() || 0).catch(() => 0)));
  const value = Math.max(...stamps).toString(36);
  versionCache = { at: now, value };
  return value;
}
export const resetMenuVersionCache = () => {
  versionCache = { at: 0, value: '' };
};

/* ------------------------------ travel styles layout ------------------------------ */

export const categoryRank = (order = []) => {
  const rank = new Map(order.map((c, i) => [c, i]));
  return (name) => (rank.has(name) ? rank.get(name) : 1000 + STYLE_CATEGORIES.indexOf(name));
};

export async function getCategoryOrder(db = prisma) {
  const root = await db.menuItem.findFirst({ where: { parentId: null, type: 'styles' } });
  const order = settingsOf(root).categoryOrder;
  return Array.isArray(order) ? order.map(canonicalCategory).filter(Boolean) : [];
}

export async function listStylesLayout(db = prisma) {
  const [rows, categoryOrder, treks] = await Promise.all([
    db.travelStyle.findMany({ orderBy: { name: 'asc' } }),
    getCategoryOrder(db),
    db.trek.findMany({ where: { visible: true, deletedAt: null }, select: { travelStyles: true } }),
  ]);
  const usage = {};
  for (const t of treks) for (const slug of t.travelStyles || []) usage[slug] = (usage[slug] || 0) + 1;
  const styles = rows.map((r) => {
    const s = settingsOf(r);
    return {
      id: r.id,
      name: r.name,
      slug: r.slug,
      category: canonicalCategory(s.category) || 'Other',
      icon: s.icon || 'Star',
      order: Number(s.order) || 0,
      featured: Boolean(s.featured),
      showInMenu: s.showInMenu !== false,
      visible: r.visible !== false,
      status: r.status,
      treks: usage[r.slug] || 0,
    };
  });
  const present = [...new Set(styles.map((s) => s.category))];
  const rank = categoryRank(categoryOrder);
  const categories = [...new Set([...categoryOrder, ...present])].sort((a, b) => rank(a) - rank(b));
  return { styles, categories, categoryOrder };
}

/**
 * Saves the whole styles layout in one go: category order, and per style its category, position
 * (renumbered 1..n within the category) and whether it shows in the menu / is featured.
 */
export async function saveStylesLayout(body = {}, db = prisma) {
  const order = (Array.isArray(body.categoryOrder) ? body.categoryOrder : []).map(canonicalCategory);
  if (order.some((c) => !c)) throw new AppError('Unknown category in the layout', 400);
  const items = Array.isArray(body.styles) ? body.styles : [];
  if (!items.length) throw new AppError('Nothing to save', 400);
  const ids = items.map((i) => String(i.id));
  if (new Set(ids).size !== ids.length) throw new AppError('A style appears twice in the layout', 400);

  const rows = await db.travelStyle.findMany({ where: { id: { in: ids } } });
  if (rows.length !== ids.length) throw new AppError('One of the travel styles no longer exists. Reload and try again.', 409);
  const byId = new Map(rows.map((r) => [r.id, r]));

  const position = {};
  const writes = items.map((i) => {
    const category = canonicalCategory(i.category);
    if (!category) throw new AppError(`Choose a category for ${byId.get(String(i.id)).name}`, 400);
    position[category] = (position[category] || 0) + 1;
    const row = byId.get(String(i.id));
    const settings = { ...settingsOf(row), category, order: position[category], showInMenu: i.showInMenu !== false, featured: Boolean(i.featured) };
    return { id: row.id, settings };
  });

  const run = async (tx) => {
    for (const w of writes) await tx.travelStyle.update({ where: { id: w.id }, data: { settings: w.settings } });
    let root = await tx.menuItem.findFirst({ where: { parentId: null, type: 'styles' } });
    if (!root) {
      root = await tx.menuItem.create({ data: { title: 'Travel Styles', slug: 'styles', type: 'styles', href: '/styles', sortOrder: 2, settings: { builtin: true } } });
    }
    await tx.menuItem.update({ where: { id: root.id }, data: { settings: { ...settingsOf(root), categoryOrder: [...new Set(order)] } } });
  };
  if (db.$transaction) await db.$transaction(run);
  else await run(db);
  return { count: writes.length };
}
