import { describe, it, expect } from 'vitest';
import { mapTravelStyleWrite, flattenTravelStyle, validateTravelStyle, canonicalCategory } from './travelStyle.mapper.js';
import { beforeTravelStyleSave, afterTravelStyleSave, afterTravelStyleDelete, styleUsage } from './travelStyle.hooks.js';

const form = {
  name: 'Peak Climbing',
  slug: 'Peak-Climbing',
  category: 'adventure',
  icon: 'Mountain',
  tagline: 'Summit a Himalayan peak',
  description: 'Technical ascents with expert guides.',
  longDescription: 'Long text',
  hero: { title: 'Climb', subtitle: 'Higher', image: 'https://img.test/a.jpg' },
  features: ['Expert guides', ' ', 'Small groups'],
  whyChoose: { title: 'Why us', reasons: [{ title: 'Safety', description: 'Always' }, { title: '', description: '' }] },
  faqs: [{ question: 'Fit?', answer: 'Yes' }, { question: '', answer: '' }],
  seo: { metaTitle: 'Peak climbing', metaDescription: 'desc', keywords: ['peak', ' '], ogImage: '' },
  featured: true,
  showInMenu: true,
  menuOrder: '3',
  translations: { fr: { name: 'Alpinisme' } },
};

const thrown = (fn) => {
  try {
    fn();
  } catch (e) {
    return e;
  }
  return null;
};

describe('travel style mapper: write', () => {
  it('saves how the photos look, keeps it on other edits and rejects unknown settings', () => {
    const existing = { id: 's1', name: 'Peak', slug: 'peak', settings: { category: 'Adventure' }, content: { tagline: 'Hello', mediaDisplay: { photos: { layout: 'grid', columns: 4 } } } };
    const data = mapTravelStyleWrite({ mediaDisplay: { photos: { layout: 'masonry' } } }, existing);
    expect(data.content.tagline).toBe('Hello');
    expect(flattenTravelStyle({ ...existing, ...data }).mediaDisplay.photos).toMatchObject({ layout: 'masonry', columns: 4 });
    expect(mapTravelStyleWrite({ tagline: 'New' }, existing).content.mediaDisplay).toEqual(existing.content.mediaDisplay);
    expect(thrown(() => mapTravelStyleWrite({ mediaDisplay: { photos: { layout: 'spiral' } } }, existing)).status).toBe(400);
  });

  it('splits the flat document into columns and JSON buckets', () => {
    const d = mapTravelStyleWrite(form);
    expect(d).toMatchObject({ name: 'Peak Climbing', slug: 'peak-climbing', status: 'PUBLISHED', visible: true });
    expect(d.settings).toEqual({
      category: 'Adventure',
      icon: 'Mountain',
      featured: true,
      showInMenu: true,
      order: 3,
      visible: true,
    });
    expect(d.content).toMatchObject({
      tagline: 'Summit a Himalayan peak',
      description: 'Technical ascents with expert guides.',
      shortDescription: 'Technical ascents with expert guides.',
      features: ['Expert guides', 'Small groups'],
      whyChoose: { title: 'Why us', reasons: [{ title: 'Safety', description: 'Always' }] },
      faqs: [{ question: 'Fit?', answer: 'Yes' }],
    });
    expect(d.content.seo).toEqual({ metaTitle: 'Peak climbing', metaDescription: 'desc', keywords: ['peak'], ogImage: '' });
    expect(d.hero).toMatchObject({ title: 'Climb', subtitle: 'Higher', image: { url: 'https://img.test/a.jpg', alt: 'Peak Climbing' } });
    expect(d.translations.fr.name).toBe('Alpinisme');
  });

  it('only writes what a partial update touches (the old PATCH wiped hero and settings)', () => {
    const existing = {
      name: 'X',
      status: 'DRAFT',
      hero: { title: 'Keep', image: { url: 'u', alt: 'a' } },
      settings: { category: 'Cultural', icon: 'Users', order: 2, featured: true },
      content: { tagline: 'keep' },
    };
    const d = mapTravelStyleWrite({ visible: false }, existing);
    expect(d).toEqual({ visible: false, settings: { ...existing.settings, visible: false } });
    expect(d.hero).toBeUndefined();
    expect(d.status).toBeUndefined();

    const d2 = mapTravelStyleWrite({ tagline: 'new' }, existing);
    expect(d2.content).toEqual({ tagline: 'new' });
    expect(d2.settings).toBeUndefined();
  });

  it('ignores the content the CRUD router injects and keeps stored keys', () => {
    const existing = { content: { tagline: 'stored', faqs: [{ question: 'q', answer: 'a' }] } };
    const d = mapTravelStyleWrite({ content: { tagline: 'injected' }, description: 'short' }, existing);
    expect(d.content.tagline).toBe('stored');
    expect(d.content.faqs).toHaveLength(1);
    expect(d.content.description).toBe('short');
  });

  it('understands the legacy dotted settings keys without wiping settings', () => {
    const existing = { settings: { category: 'Cultural', order: 4 }, content: {} };
    const d = mapTravelStyleWrite({ 'settings.featured': true, 'settings.order': '7' }, existing);
    expect(d.settings).toEqual({ category: 'Cultural', order: 7, featured: true });
  });

  it('merges translations per locale', () => {
    const d = mapTravelStyleWrite({ translations: { fr: { name: 'Salut' } } }, { translations: { de: { name: 'Hallo' } } });
    expect(d.translations).toEqual({ de: { name: 'Hallo' }, fr: { name: 'Salut' } });
  });

  it('accepts status aliases and rejects unknown ones', () => {
    expect(mapTravelStyleWrite({ ...form, status: 'draft' }).status).toBe('DRAFT');
    expect(thrown(() => mapTravelStyleWrite({ ...form, status: 'nope' }))?.status).toBe(400);
  });
});

describe('travel style mapper: validation', () => {
  it('requires name, slug and a known category on create', () => {
    const e = validateTravelStyle({});
    expect(Object.keys(e)).toEqual(expect.arrayContaining(['name', 'slug', 'category']));
    expect(validateTravelStyle({ ...form, slug: 'bad slug!' }).slug).toBeTruthy();
    expect(validateTravelStyle({ ...form, category: 'banana' }).category).toBeTruthy();
    expect(validateTravelStyle({ ...form, icon: 'Banana' }).icon).toBeTruthy();
  });

  it('does not re-validate untouched fields on update', () => {
    expect(validateTravelStyle({ featured: true }, { settings: { category: 'Legacy' } })).toEqual({});
    expect(validateTravelStyle({ category: 'Legacy' }, { settings: { category: 'Legacy' } })).toEqual({});
  });

  it('checks lengths, image sources and order', () => {
    expect(validateTravelStyle({ ...form, description: 'x'.repeat(401) }).description).toBeTruthy();
    expect(validateTravelStyle({ ...form, hero: { image: 'javascript:alert(1)' } })['hero.image']).toBeTruthy();
    expect(validateTravelStyle({ ...form, menuOrder: -1 }).menuOrder).toBeTruthy();
    expect(validateTravelStyle({ ...form, features: Array(13).fill('x') }).features).toBeTruthy();
  });

  it('throws a 400 with field errors from the mapper', () => {
    const err = thrown(() => mapTravelStyleWrite({ ...form, name: '' }));
    expect(err.status).toBe(400);
    expect(err.details.fields.name).toBeTruthy();
  });

  it('resolves category spellings', () => {
    expect(canonicalCategory('family adventure')).toBe('Family Adventure');
    expect(canonicalCategory('others')).toBe('Other');
    expect(canonicalCategory('nope')).toBe('');
  });
});

describe('travel style mapper: flatten', () => {
  it('round trips the document', () => {
    const flat = flattenTravelStyle({ id: 's1', visible: true, ...mapTravelStyleWrite(form) });
    expect(flat).toMatchObject({
      category: 'Adventure',
      icon: 'Mountain',
      tagline: 'Summit a Himalayan peak',
      description: 'Technical ascents with expert guides.',
      featured: true,
      showInMenu: true,
      menuOrder: 3,
    });
    expect(flat.hero.image).toEqual({ url: 'https://img.test/a.jpg', alt: 'Peak Climbing' });
    expect(flat.features).toEqual(['Expert guides', 'Small groups']);
    expect(flat.seo.ogImage).toEqual({ url: '' });
    expect(flat.settings.visible).toBe(true);
  });

  it('reads the seeded shape (shortDescription only, empty hero)', () => {
    const flat = flattenTravelStyle({
      id: 's2',
      name: 'Wildlife & Nature',
      visible: true,
      hero: {},
      content: { shortDescription: 'Parks and birdlife.' },
      settings: { icon: 'Leaf', order: 2, category: 'Nature', showInMenu: true },
    });
    expect(flat.description).toBe('Parks and birdlife.');
    expect(flat.category).toBe('Nature');
    expect(flat.hero.image.url).toBe('');
    expect(flat.hero.image.alt).toBe('Wildlife & Nature');
    expect(flat.features).toEqual([]);
  });

  it('turns legacy feature objects into strings and reflects hidden styles in settings.visible', () => {
    const flat = flattenTravelStyle({ id: 's3', name: 'N', visible: false, content: { features: [{ title: 'A' }, 'B'] }, settings: {} });
    expect(flat.features).toEqual(['A', 'B']);
    expect(flat.settings.visible).toBe(false);
  });
});

describe('travel style hooks', () => {
  it('returns a 409 for a duplicate slug', async () => {
    const db = { travelStyle: { findFirst: async () => ({ name: 'Other' }) } };
    const err = await beforeTravelStyleSave({ slug: 'a' }, null, null, db).catch((e) => e);
    expect(err.status).toBe(409);
    expect(err.details.fields.slug).toBeTruthy();
  });

  it('skips the slug check when the slug is unchanged', async () => {
    const db = { travelStyle: { findFirst: async () => { throw new Error('should not query'); } } };
    await expect(beforeTravelStyleSave({ slug: 'a' }, { id: '1', slug: 'a' }, null, db)).resolves.toBeUndefined();
  });

  it('carries a slug change through to treks, tours, activities and leaves a redirect', async () => {
    const sql = [];
    const redirects = { deleted: null, upserted: null };
    const db = {
      $executeRaw: async (strings, ...values) => sql.push({ text: strings.join('?'), values }),
      redirect: {
        deleteMany: async (a) => (redirects.deleted = a),
        upsert: async (a) => (redirects.upserted = a),
      },
    };
    await afterTravelStyleSave({ slug: 'new' }, { slug: 'old' }, db);
    expect(sql).toHaveLength(3);
    expect(sql.every((q) => q.text.includes('array_replace') && q.values[0] === 'old' && q.values[1] === 'new')).toBe(true);
    expect(redirects.deleted.where.fromPath).toBe('/styles/new');
    expect(redirects.upserted.create).toMatchObject({ fromPath: '/styles/old', toPath: '/styles/new', statusCode: 301 });

    sql.length = 0;
    await afterTravelStyleSave({ slug: 'same' }, { slug: 'same' }, db);
    await afterTravelStyleSave({ slug: 'new' }, null, db);
    expect(sql).toHaveLength(0);
  });

  it('detaches a deleted style and removes its gallery', async () => {
    const sql = [];
    let gallery = null;
    const db = {
      $executeRaw: async (strings, ...values) => sql.push({ text: strings.join('?'), values }),
      gallery: { deleteMany: async (a) => (gallery = a) },
    };
    await afterTravelStyleDelete({ id: 's1', slug: 'gone' }, db);
    expect(sql).toHaveLength(3);
    expect(sql.every((q) => q.text.includes('array_remove') && q.values[0] === 'gone')).toBe(true);
    expect(gallery.where).toEqual({ entityType: 'travelStyle', entityId: 's1' });
  });

  it('counts treks and tours per style slug', async () => {
    const db = {
      trek: { findMany: async () => [{ travelStyles: ['a', 'a', 'b'] }, { travelStyles: ['a'] }] },
      tour: { findMany: async () => [{ travelStyles: ['b'] }] },
    };
    expect(await styleUsage(db)).toEqual({ a: { treks: 2, tours: 0 }, b: { treks: 1, tours: 1 } });
  });
});
