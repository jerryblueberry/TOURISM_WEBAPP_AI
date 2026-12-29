import { describe, it, expect } from 'vitest';
import { mapTourWrite, flattenTour, validateTour, normalizeDifficulty } from './tour.mapper.js';
import { beforeTourSave } from './tour.hooks.js';

const form = {
  title: 'Everest Base Camp Trek',
  slug: 'everest-base-camp-trek',
  type: 'trek',
  countryId: 'c1',
  regionId: 'r1',
  description: 'Short pitch',
  longDescription: 'Long text',
  difficulty: 'Challenging',
  price: { amount: '1450', currency: 'USD', pricePer: 'person', discount: '10' },
  duration: { days: '14', nights: '13' },
  groupSize: { min: '2', max: '12' },
  heroImage: 'https://img.test/a.jpg',
  gallery: ['https://img.test/1.jpg', '/uploads/2.jpg'],
  highlights: ['Kala Patthar', ' ', 'Namche'],
  itinerary: [
    { day: 1, title: 'Fly to Lukla', description: 'Short flight', activities: ['Trek to Phakding'], meals: { breakfast: true } },
    { day: 2, title: '', description: '', activities: [], accommodation: '' },
  ],
  seo: { metaTitle: 'EBC', metaDescription: 'desc', keywords: ['ebc'], ogImage: 'https://img.test/og.jpg' },
  settings: { order: '3', showInMenu: true },
  travelStyles: ['adventure', 'adventure'],
  translations: { fr: { title: 'Trek du camp de base' } },
};

const thrown = (fn) => {
  try {
    fn();
  } catch (e) {
    return e;
  }
  return null;
};

describe('tour mapper: write', () => {
  it('splits the flat document into columns and JSON buckets', () => {
    const data = mapTourWrite(form, null);
    expect(data.title).toBe('Everest Base Camp Trek');
    expect(data.pricing).toMatchObject({ priceFrom: 1450, currency: 'USD', pricePer: 'person', discount: 10 });
    expect(data.content).toMatchObject({
      shortDescription: 'Short pitch',
      difficulty: 'Challenging',
      durationDays: 14,
      durationNights: 13,
      groupSize: { min: 2, max: 12 },
      highlights: ['Kala Patthar', 'Namche'],
    });
    expect(data.content.itinerary).toHaveLength(1); // blank day dropped
    expect(data.meta).toMatchObject({ seoTitle: 'EBC', keywords: ['ebc'], ogImage: 'https://img.test/og.jpg' });
    expect(data.settings).toEqual({ order: 3, showInMenu: true });
    expect(data.heroImage).toBe('https://img.test/a.jpg');
    expect(data.gallery).toEqual(['https://img.test/1.jpg', '/uploads/2.jpg']);
    expect(data.images[0]).toMatchObject({ url: 'https://img.test/1.jpg' });
    expect(data.travelStyles).toEqual(['adventure']);
    expect(data.status).toBe('PUBLISHED');
    expect(data.visible).toBe(true);
    expect(data.translations.fr.title).toBe('Trek du camp de base');
  });

  it('only writes what a partial update touches and keeps other content', () => {
    const existing = { type: 'trek', content: { shortDescription: 'keep', durationDays: 5 }, pricing: { priceFrom: 99 } };
    expect(mapTourWrite({ visible: false }, existing)).toEqual({ visible: false });
    const data = mapTourWrite({ duration: { days: 7 } }, existing);
    expect(data.content).toEqual({ shortDescription: 'keep', durationDays: 7 });
    expect(data.pricing).toBeUndefined();
  });

  it('merges translations per language and keeps unrelated locales', () => {
    const existing = { translations: { es: { title: 'Trek' }, fr: { title: 'old' } } };
    const data = mapTourWrite({ translations: { fr: { title: 'new' } } }, existing);
    expect(data.translations).toEqual({ es: { title: 'Trek' }, fr: { title: 'new' } });
  });

  it('accepts legacy status labels', () => {
    expect(mapTourWrite({ status: 'active' }, { type: 'tour' }).status).toBe('PUBLISHED');
    expect(mapTourWrite({ status: 'draft' }, { type: 'tour' }).status).toBe('DRAFT');
    expect(thrown(() => mapTourWrite({ status: 'nope' }, { type: 'tour' })).status).toBe(400);
  });
});

describe('tour mapper: photo display', () => {
  it('saves how the photos look, keeps other content and reads it back', () => {
    const existing = { type: 'tour', title: 'T', content: { shortDescription: 'keep', mediaDisplay: { photos: { layout: 'grid', columns: 4 } } } };
    const data = mapTourWrite({ mediaDisplay: { photos: { layout: 'carousel' } } }, existing);
    expect(data.content.shortDescription).toBe('keep');
    expect(data.content.mediaDisplay.photos).toMatchObject({ layout: 'carousel', columns: 4 });
    expect(flattenTour({ ...existing, ...data }).mediaDisplay.photos.layout).toBe('carousel');
  });

  it('keeps the photo display when something else is saved', () => {
    const existing = { type: 'tour', content: { mediaDisplay: { photos: { layout: 'slider' } } } };
    expect(mapTourWrite({ description: 'New' }, existing).content.mediaDisplay).toEqual({ photos: { layout: 'slider' } });
  });

  it('rejects unknown settings and route maps', () => {
    expect(validateTour({ mediaDisplay: { photos: { layout: 'spiral' } } }, { title: 'x' })).toHaveProperty(['mediaDisplay.photos']);
    expect(validateTour({ mediaDisplay: { routeMaps: { layout: 'grid' } } }, { title: 'x' })).toHaveProperty('mediaDisplay');
  });
});

describe('tour mapper: validation', () => {
  it('requires a title and slug on create', () => {
    const err = thrown(() => mapTourWrite({}, null));
    expect(err.status).toBe(400);
    expect(err.details.fields).toMatchObject({ title: expect.any(String), slug: expect.any(String) });
  });

  it('does not require them on update', () => {
    expect(validateTour({ featured: true }, { title: 'x' })).toEqual({});
  });

  it('checks numbers, ranges and links', () => {
    const errors = validateTour(
      {
        title: 't',
        slug: 'Bad Slug',
        type: 'spaceship',
        price: { amount: -5, discount: 120, currency: 'ZZZ' },
        duration: { days: 1.5 },
        groupSize: { min: 10, max: 2 },
        seo: { canonicalUrl: 'nope', metaTitle: 'x'.repeat(130) },
      },
      null
    );
    expect(Object.keys(errors).sort()).toEqual(
      [
        'duration.days',
        'groupSize.max',
        'price.amount',
        'price.currency',
        'price.discount',
        'seo.canonicalUrl',
        'seo.metaTitle',
        'slug',
        'type',
      ].sort()
    );
  });

  it('keeps a legacy type that is already stored', () => {
    expect(validateTour({ type: 'legacy-thing' }, { type: 'legacy-thing' })).toEqual({});
  });

  it('rejects an oversized itinerary', () => {
    const itinerary = Array.from({ length: 61 }, (_, i) => ({ day: i + 1, title: `d${i}` }));
    expect(validateTour({ itinerary }, { title: 'x' }).itinerary).toBeTruthy();
  });
});

describe('tour mapper: read', () => {
  const row = {
    id: 't1',
    title: 'Kathmandu Cultural Tour',
    heroImage: '/uploads/a.jpg',
    gallery: [],
    images: [],
    content: { difficulty: 'EASY', durationDays: 1, shortDescription: 'One day' },
    pricing: { currency: 'USD', priceFrom: 89 },
    meta: { seoTitle: 'KCT' },
    settings: {},
    visible: true,
    featured: true,
    status: 'PUBLISHED',
    country: { name: 'Nepal', slug: 'nepal' },
  };

  it('flattens seed-style rows for the public pages and admin form', () => {
    const flat = flattenTour(row);
    expect(flat.description).toBe('One day');
    expect(flat.difficulty).toBe('Easy');
    expect(flat.price).toMatchObject({ amount: 89, currency: 'USD', pricePer: 'person' });
    expect(flat.duration).toEqual({ days: 1, nights: 0 });
    expect(flat.heroImage).toEqual({ url: '/uploads/a.jpg', alt: 'Kathmandu Cultural Tour' });
    expect(flat.seo.metaTitle).toBe('KCT');
    expect(flat.settings).toMatchObject({ visible: true, featured: true, status: 'active' });
    expect(flat.countryName).toBe('Nepal');
    expect(flat.itinerary).toEqual([]);
  });

  it('round-trips through write', () => {
    const flat = flattenTour(mapTourWrite(form, null));
    const again = mapTourWrite({ ...flat, heroImage: flat.heroImage.url, gallery: flat.gallery }, null);
    expect(again.content).toMatchObject({ durationDays: 14, shortDescription: 'Short pitch' });
    expect(again.pricing.priceFrom).toBe(1450);
  });

  it('normalises difficulty casing', () => {
    expect(normalizeDifficulty('MODERATE')).toBe('Moderate');
    expect(normalizeDifficulty('')).toBe('N/A');
  });
});

describe('tour hooks', () => {
  const db = (over = {}) => ({
    country: { findUnique: async ({ where }) => (where.id === 'c1' ? { id: 'c1' } : null) },
    region: {
      findUnique: async ({ where }) => (where.id === 'r1' ? { countryId: 'c1', name: 'Everest' } : null),
    },
    trek: { findFirst: async ({ where }) => (where.id === 'k1' ? { regionId: 'r1', title: 'EBC' } : null) },
    tour: { findFirst: async () => null },
    ...over,
  });

  it('accepts a consistent country > region > trek chain', async () => {
    await expect(beforeTourSave({ countryId: 'c1', regionId: 'r1', trekId: 'k1' }, null, null, db())).resolves.toBeUndefined();
  });

  it('rejects unknown or mismatched locations with the field name', async () => {
    const e1 = await beforeTourSave({ countryId: 'zzz' }, null, null, db()).catch((e) => e);
    expect(e1.details.fields.countryId).toBeTruthy();
    const e2 = await beforeTourSave({ regionId: 'r1' }, { countryId: 'other' }, null, db()).catch((e) => e);
    expect(e2.details.fields.regionId).toMatch(/not in the selected country/);
    const e3 = await beforeTourSave({ trekId: 'k1' }, { regionId: 'r2' }, null, db()).catch((e) => e);
    expect(e3.details.fields.trekId).toMatch(/not in the selected region/);
  });

  it('returns a 409 for a duplicate slug', async () => {
    const d = db({ tour: { findFirst: async () => ({ title: 'Other tour' }) } });
    const err = await beforeTourSave({ slug: 'taken' }, null, null, d).catch((e) => e);
    expect(err.status).toBe(409);
    expect(err.details.fields.slug).toMatch(/Other tour/);
  });

  it('does not re-check the slug when it is unchanged', async () => {
    const d = db({ tour: { findFirst: async () => { throw new Error('should not be called'); } } });
    await expect(beforeTourSave({ slug: 'same' }, { id: 't', slug: 'same' }, null, d)).resolves.toBeUndefined();
  });
});
