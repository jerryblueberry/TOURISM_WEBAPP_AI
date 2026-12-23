import { describe, it, expect, vi } from 'vitest';
import { mapTrekWrite, flattenTrek, validateTrek, normalizeTrekStatus } from './trek.mapper.js';
import { beforeTrekSave, afterTrekSave } from './trek.hooks.js';

const thrown = (fn) => {
  try {
    fn();
  } catch (e) {
    return e;
  }
  return null;
};

const form = {
  title: 'Everest Base Camp',
  slug: 'everest-base-camp',
  subtitle: 'Classic',
  shortDescription: 'Short pitch',
  overview: 'Long text',
  countryId: 'c1',
  regionId: 'r1',
  difficulty: 'CHALLENGING',
  durationDays: '14',
  maxAltitudeM: '5545',
  priceFrom: '1450',
  currency: 'USD',
  bestMonths: [10, 3, 4],
  groupSizeMin: '2',
  groupSizeMax: '12',
  status: 'PUBLISHED',
  visible: true,
  content: { highlights: ['Kala Patthar'], faq: [{ question: 'Q?', answer: 'A.' }, { question: '', answer: 'x' }] },
  pricing: { priceIncludes: ['Guide', ' '] },
  meta: { seoTitle: 'EBC', keywords: ['ebc', ''] },
  translations: { fr: { title: 'Camp de base' } },
};

describe('mapTrekWrite', () => {
  it('maps a full create body to columns and buckets', () => {
    const d = mapTrekWrite({ ...form }, null);
    expect(d).toMatchObject({
      title: 'Everest Base Camp',
      slug: 'everest-base-camp',
      summary: 'Short pitch',
      overview: 'Long text',
      difficulty: 'CHALLENGING',
      durationDays: 14,
      maxAltitudeM: 5545,
      priceFrom: 1450,
      groupSizeMin: 2,
      groupSizeMax: 12,
      status: 'PUBLISHED',
      bestMonths: [3, 4, 10],
    });
    expect(d.content.faq).toEqual([{ question: 'Q?', answer: 'A.' }]);
    expect(d.pricing).toMatchObject({ priceFrom: 1450, currency: 'USD', priceIncludes: ['Guide'] });
    expect(d.meta.keywords).toEqual(['ebc']);
  });

  it('a partial PATCH writes only what it carries (no wiped gallery / content / translations)', () => {
    const existing = { id: 't', slug: 'a', content: { highlights: ['x'], extra: { equipment: { required: ['boots'] } } }, translations: { fr: { title: 'T' } } };
    const d = mapTrekWrite({ visible: false, content: existing.content }, existing);
    expect(d.visible).toBe(false);
    expect(d).not.toHaveProperty('gallery');
    expect(d).not.toHaveProperty('translations');
    expect(d).not.toHaveProperty('title');
    expect(d.content.extra.equipment.required).toEqual(['boots']);
  });

  it('accepts the legacy editor field names', () => {
    const d = mapTrekWrite(
      { duration: '10', maxAltitude: '4000', altitudeGain: '600', groupSize: { min: '2', max: '8', ideal: '5' }, difficulty: 'Hard', status: 'active', description: 'Long', shortDescription: 'Short', pricing: { priceFrom: '900', currency: 'EUR', priceNotes: 'n' }, categories: ['a'] },
      { id: 't', slug: 's', content: {} }
    );
    expect(d).toMatchObject({ durationDays: 10, maxAltitudeM: 4000, altitudeGainM: 600, groupSizeMin: 2, groupSizeMax: 8, difficulty: 'CHALLENGING', status: 'PUBLISHED', overview: 'Long', summary: 'Short', priceFrom: 900, currency: 'EUR', categoryIds: ['a'] });
    expect(d.pricing.priceNotes).toBe('n');
    expect(d.content.extra.groupSize).toEqual({ ideal: '5' });
  });

  it('column names win over legacy aliases', () => {
    const d = mapTrekWrite({ durationDays: 5, duration: 99 }, { id: 't', slug: 's', content: {} });
    expect(d.durationDays).toBe(5);
  });

  it('keeps legacy-only sections in content.extra and merges them with what is stored', () => {
    const existing = { id: 't', slug: 's', content: { extra: { health: { medicalChecks: 'old' }, tags: ['a'] } } };
    const d = mapTrekWrite({ safety: { riskLevel: 'low' }, content: { extra: { hacked: 1 }, rewards: ['r'] } }, existing);
    expect(d.content.extra).toEqual({ health: { medicalChecks: 'old' }, tags: ['a'], safety: { riskLevel: 'low' } });
    expect(d.content.rewards).toEqual(['r']);
  });

  it('merges a section one level deep so an editor that shows only some fields keeps the rest', () => {
    const existing = { id: 't', slug: 's', content: { extra: { equipment: { required: ['boots'], packingList: 'https://x/p.pdf' }, permits: [{ name: 'TIMS' }] } } };
    const d = mapTrekWrite({ equipment: { required: ['boots', 'poles'] }, permits: [{ name: 'ACAP' }] }, existing);
    expect(d.content.extra.equipment).toEqual({ required: ['boots', 'poles'], packingList: 'https://x/p.pdf' });
    expect(d.content.extra.permits).toEqual([{ name: 'ACAP' }]);
  });

  it('shapes itinerary days for the public itinerary display', () => {
    const f = flattenTrek({
      id: 'x', slug: 's', content: {}, faqs: [],
      itineraryDays: [{ dayNumber: 1, title: 'Lukla', description: 'd', altitude: 2840, distanceKm: 7.5, accommodation: 'Lodge', meals: 'B, L, D' }, { dayNumber: 2, title: 'Rest', altitude: null, distanceKm: null, accommodation: null, meals: null }],
    });
    expect(f.itinerary[0]).toMatchObject({ day: 1, altitude: { end: 2840 }, walkingDistance: 7.5, accommodation: { name: 'Lodge' }, meals: 'B, L, D' });
    expect(f.itinerary[1].altitude).toBeUndefined();
    expect(f.itinerary[1].accommodation).toBeUndefined();
  });

  it('deep-merges translations so French text written elsewhere survives', () => {
    const existing = { id: 't', slug: 's', translations: { fr: { title: 'Ancien', equipment: { required: ['bottes'] } } } };
    const d = mapTrekWrite({ translations: { fr: { title: 'Nouveau', shortDescription: 'Court' } } }, existing);
    expect(d.translations.fr).toEqual({ title: 'Nouveau', equipment: { required: ['bottes'] }, shortDescription: 'Court' });
  });

  it('clearing a number column stores null', () => {
    const d = mapTrekWrite({ maxAltitudeM: '' }, { id: 't', slug: 's' });
    expect(d.maxAltitudeM).toBeNull();
  });

  it('keeps the price bucket in step with the price columns', () => {
    const d = mapTrekWrite({ priceFrom: 500 }, { id: 't', slug: 's', pricing: { priceExcludes: ['Tips'], priceFrom: 100 } });
    expect(d.pricing).toEqual({ priceExcludes: ['Tips'], priceFrom: 500 });
  });
});

describe('validateTrek', () => {
  it('requires title and a clean slug on create', () => {
    const e = thrown(() => mapTrekWrite({ title: ' ', slug: 'Bad Slug' }, null));
    expect(e.status).toBe(400);
    expect(e.details.fields).toMatchObject({ title: expect.any(String), slug: expect.any(String) });
  });

  it('does not validate untouched fields on update', () => {
    expect(validateTrek({ visible: false }, { id: 't' })).toEqual({});
  });

  it('checks ranges, group size order, months, currency and status', () => {
    const errs = validateTrek(
      { durationDays: 0, maxAltitudeM: 12000, priceFrom: -1, groupSizeMin: 10, groupSizeMax: 3, bestMonths: [13], currency: 'XXX', status: 'nope', difficulty: 'wild' },
      { id: 't' }
    );
    expect(Object.keys(errs).sort()).toEqual(['bestMonths', 'currency', 'difficulty', 'durationDays', 'groupSizeMax', 'maxAltitudeM', 'priceFrom', 'status']);
  });

  it('only lets http(s) links through in the advanced sections', () => {
    const errs = validateTrek(
      { externalLinks: { video: 'javascript:alert(1)', blog: 'https://ok.example/x', photos: '' }, equipment: { packingList: 'data:text/html,x' }, videos: ['https://youtu.be/x', 'vbscript:x'], ageRestriction: { min: 70, max: 16 }, totalDistance: -3 },
      { id: 't' }
    );
    expect(Object.keys(errs).sort()).toEqual(['ageRestriction.max', 'equipment.packingList', 'externalLinks.video', 'totalDistance', 'videos']);
    expect(validateTrek({ externalLinks: { video: 'https://a.b/c' }, equipment: { packingList: '/files/p.pdf' }, ageRestriction: { min: '', max: '' } }, { id: 't' })).toEqual({});
  });

  it('rejects non-numeric values', () => {
    expect(validateTrek({ durationDays: 'abc' }, { id: 't' }).durationDays).toBeTruthy();
  });

  it('normalises status words from both editors', () => {
    expect(normalizeTrekStatus('active')).toBe('PUBLISHED');
    expect(normalizeTrekStatus('inactive')).toBe('DRAFT');
    expect(normalizeTrekStatus('archived')).toBe('ARCHIVED');
    expect(normalizeTrekStatus('???')).toBeNull();
  });
});

describe('flattenTrek', () => {
  const row = {
    id: 't1',
    title: 'Langtang',
    summary: 'Short',
    overview: 'Long',
    durationDays: 10,
    maxAltitudeM: 4984,
    altitudeGainM: 550,
    groupSizeMin: 2,
    groupSizeMax: 12,
    priceFrom: 890,
    currency: 'USD',
    categoryIds: ['c'],
    content: { highlights: ['a'], extra: { equipment: { required: ['boots'] }, groupSize: { ideal: 6 } } },
    pricing: { priceIncludes: ['Guide'], priceFrom: 1 },
    meta: { ogImage: { url: 'https://x/y.jpg' } },
    faqs: [{ question: 'Q', answer: 'A' }],
    itineraryDays: [],
  };

  it('exposes legacy aliases and lifts content.extra to the top level', () => {
    const f = flattenTrek(row);
    expect(f).toMatchObject({ duration: 10, maxAltitude: 4984, altitudeGain: 550, shortDescription: 'Short', description: 'Long', _id: 't1' });
    expect(f.groupSize).toEqual({ ideal: 6, min: 2, max: 12 });
    expect(f.equipment).toEqual({ required: ['boots'] });
    expect(f.content).not.toHaveProperty('extra');
    expect(f.pricing.priceFrom).toBe(890); // the column wins over the bucket
    expect(f.meta.ogImage).toBe('https://x/y.jpg');
    expect(f.categories).toEqual(['c']);
  });

  it('falls back to Faq rows until content.faq exists, then content.faq wins (even when empty)', () => {
    expect(flattenTrek(row).content.faq).toEqual([{ question: 'Q', answer: 'A' }]);
    expect(flattenTrek({ ...row, content: { faq: [] } }).content.faq).toEqual([]);
  });

  it('write -> read round trip keeps the form values', () => {
    const data = mapTrekWrite({ ...form }, null);
    const back = flattenTrek({ id: 'x', ...data, faqs: [], itineraryDays: [] });
    expect(back).toMatchObject({ title: 'Everest Base Camp', duration: 14, durationDays: 14, shortDescription: 'Short pitch', description: 'Long text' });
    expect(back.content.faq).toHaveLength(1);
  });
});

/* ------------------------------------ hooks ------------------------------------ */

const db = (over = {}) => ({
  country: { findUnique: vi.fn(async ({ where }) => (where.id === 'c1' ? { id: 'c1', name: 'Nepal' } : null)) },
  region: {
    findUnique: vi.fn(async ({ where }) =>
      where.id === 'r1' ? { id: 'r1', name: 'Khumbu', countryId: 'c1', slug: 'khumbu' } : where.id === 'r2' ? { id: 'r2', name: 'Goa', countryId: 'c2', slug: 'goa' } : null
    ),
  },
  trek: { findFirst: vi.fn(async () => null) },
  travelStyle: { findMany: vi.fn(async () => [{ slug: 'adventure' }]) },
  faq: { deleteMany: vi.fn(async () => ({})), createMany: vi.fn(async () => ({})) },
  redirect: { upsert: vi.fn(async () => ({})), deleteMany: vi.fn(async () => ({})) },
  ...over,
});

describe('trek hooks', () => {
  it('fills the place names and the publish date', async () => {
    const data = { countryId: 'c1', regionId: 'r1', status: 'PUBLISHED' };
    await beforeTrekSave(data, null, null, db());
    expect(data.countryName).toBe('Nepal');
    expect(data.regionName).toBe('Khumbu');
    expect(data.publishedAt).toBeInstanceOf(Date);
  });

  it('rejects unknown places, a region from another country and unknown styles', async () => {
    const e1 = await beforeTrekSave({ countryId: 'zzz' }, null, null, db()).catch((e) => e);
    expect(e1.details.fields.countryId).toBeTruthy();
    const e2 = await beforeTrekSave({ regionId: 'r2' }, { countryId: 'c1' }, null, db()).catch((e) => e);
    expect(e2.details.fields.regionId).toMatch(/not in the selected country/);
    const e3 = await beforeTrekSave({ countryId: 'c1' }, { regionId: 'r2', countryId: 'c2' }, null, db()).catch((e) => e);
    expect(e3.details.fields.regionId).toBeTruthy();
    const e4 = await beforeTrekSave({ travelStyles: ['nope'] }, null, null, db()).catch((e) => e);
    expect(e4.details.fields.travelStyles).toMatch(/nope/);
  });

  it('gives a friendly 409 for a duplicate slug and allows keeping your own', async () => {
    const d = db({ trek: { findFirst: vi.fn(async () => ({ title: 'Other' })) } });
    const err = await beforeTrekSave({ slug: 'taken' }, null, null, d).catch((e) => e);
    expect(err.status).toBe(409);
    await expect(beforeTrekSave({ slug: 'same' }, { id: 't', slug: 'same' }, null, d)).resolves.toBeUndefined();
  });

  it('mirrors changed FAQs into the Faq table and leaves a redirect when the slug changes', async () => {
    const d = db({ country: { findUnique: vi.fn(async () => ({ slug: 'nepal' })) }, region: { findUnique: vi.fn(async () => ({ slug: 'khumbu' })) } });
    const item = { id: 't', slug: 'new', countryId: 'c1', regionId: 'r1', country: { slug: 'nepal' }, region: { slug: 'khumbu' }, content: { faq: [{ question: 'Q', answer: 'A' }] } };
    const existing = { id: 't', slug: 'old', countryId: 'c1', regionId: 'r1', content: {} };
    await afterTrekSave(item, existing, d);
    expect(d.faq.deleteMany).toHaveBeenCalled();
    expect(d.faq.createMany.mock.calls[0][0].data[0]).toMatchObject({ question: 'Q', sortOrder: 0 });
    expect(d.redirect.upsert.mock.calls[0][0].where.fromPath).toBe('/nepal/khumbu/old');
    expect(d.redirect.upsert.mock.calls[0][0].create.toPath).toBe('/nepal/khumbu/new');
  });

  it('does nothing extra when FAQs and slug are unchanged', async () => {
    const d = db();
    const same = { id: 't', slug: 's', countryId: 'c1', regionId: 'r1', content: { faq: [{ question: 'Q', answer: 'A' }] } };
    await afterTrekSave(same, same, d);
    expect(d.faq.deleteMany).not.toHaveBeenCalled();
    expect(d.redirect.upsert).not.toHaveBeenCalled();
  });
});
