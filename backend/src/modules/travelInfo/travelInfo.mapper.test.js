import { describe, it, expect } from 'vitest';
import { mapTravelInfoWrite, flattenTravelInfo, toTravelInfoCard, validateTravelInfo } from './travelInfo.mapper.js';
import { beforeTravelInfoSave } from './travelInfo.hooks.js';

const form = {
  title: 'Nepal Visa Guide',
  slug: 'Nepal-Visa-Guide',
  category: 'visa',
  shortDescription: 'How to get a visa',
  description: 'Long intro',
  heroImage: 'https://img.test/a.jpg',
  sections: [
    { title: 'On arrival', content: 'Airport desk', bullets: ['Passport', ' '] },
    { title: '', content: '', bullets: [] },
  ],
  practicalInfo: {
    importantNotes: ['Carry cash', ' '],
    requirements: ['Passport valid 6 months'],
    documents: [],
    costs: [{ label: '15 days', amount: 'USD 30', note: '' }, { label: '', amount: '', note: '' }],
  },
  countryIds: ['c1', 'c1'],
  faqs: [{ question: 'Can I extend?', answer: 'Yes' }, { question: '', answer: '' }],
  links: [{ label: 'Official site', url: 'https://nepalimmigration.gov.np' }],
  seo: { metaTitle: 'Nepal visa', metaDescription: 'desc', keywords: ['visa'], ogImage: '' },
  menuOrder: '4',
  showInMenu: true,
  featured: true,
  translations: { fr: { title: 'Guide du visa' } },
};

const thrown = (fn) => {
  try {
    fn();
  } catch (e) {
    return e;
  }
  return null;
};

describe('travel info mapper: write', () => {
  it('saves how the photos look, keeps it on other edits and rejects unknown settings', () => {
    const existing = { id: 'g1', title: 'Visa', slug: 'visa', category: 'visa', content: { description: 'Hello', mediaDisplay: { photos: { layout: 'grid', columns: 4 } } } };
    const data = mapTravelInfoWrite({ mediaDisplay: { photos: { layout: 'masonry' } } }, existing);
    expect(data.content.description).toBe('Hello');
    expect(flattenTravelInfo({ ...existing, ...data }).mediaDisplay.photos).toMatchObject({ layout: 'masonry', columns: 4 });
    expect(mapTravelInfoWrite({ description: 'New' }, existing).content.mediaDisplay).toEqual(existing.content.mediaDisplay);
    expect(thrown(() => mapTravelInfoWrite({ mediaDisplay: { photos: { layout: 'spiral' } } }, existing)).status).toBe(400);
  });

  it('splits the flat document into columns and JSON buckets', () => {
    const d = mapTravelInfoWrite(form);
    expect(d).toMatchObject({
      title: 'Nepal Visa Guide',
      slug: 'nepal-visa-guide',
      category: 'visa',
      status: 'PUBLISHED',
      visible: true,
      featured: true,
      showInMenu: true,
      sortOrder: 4,
      countryIds: ['c1'],
    });
    expect(d.content).toEqual({
      shortDescription: 'How to get a visa',
      description: 'Long intro',
      faqs: [{ question: 'Can I extend?', answer: 'Yes' }],
      links: [{ label: 'Official site', url: 'https://nepalimmigration.gov.np' }],
    });
    expect(d.sections).toEqual([{ title: 'On arrival', content: 'Airport desk', bullets: ['Passport'] }]);
    expect(d.practicalInfo.importantNotes).toEqual(['Carry cash']);
    expect(d.practicalInfo.costs).toEqual([{ label: '15 days', amount: 'USD 30', note: '' }]);
    expect(d.media).toEqual({ heroImage: 'https://img.test/a.jpg' });
    expect(d.meta.seoTitle).toBe('Nepal visa');
    expect(d.translations.fr.title).toBe('Guide du visa');
  });

  it('only writes what a partial update touches', () => {
    const existing = { title: 'X', category: 'visa', content: { shortDescription: 'keep', faqs: [{ question: 'q', answer: 'a' }] } };
    expect(mapTravelInfoWrite({ visible: false }, existing)).toEqual({ visible: false });
    const d = mapTravelInfoWrite({ shortDescription: 'new' }, existing);
    expect(d.content).toEqual({ shortDescription: 'new', faqs: [{ question: 'q', answer: 'a' }] });
  });

  it('merges translations per locale', () => {
    const existing = { translations: { de: { title: 'Hallo' } } };
    const d = mapTravelInfoWrite({ translations: { fr: { title: 'Salut' } } }, existing);
    expect(d.translations).toEqual({ de: { title: 'Hallo' }, fr: { title: 'Salut' } });
  });

  it('accepts status aliases and rejects unknown ones', () => {
    expect(mapTravelInfoWrite({ ...form, status: 'draft' }).status).toBe('DRAFT');
    expect(thrown(() => mapTravelInfoWrite({ ...form, status: 'nope' }))?.status).toBe(400);
  });
});

describe('travel info mapper: validation', () => {
  it('requires title, slug and a known category on create', () => {
    const e = validateTravelInfo({});
    expect(Object.keys(e)).toEqual(expect.arrayContaining(['title', 'slug', 'category']));
    expect(validateTravelInfo({ ...form, slug: 'bad slug!' }).slug).toBeTruthy();
    expect(validateTravelInfo({ ...form, category: 'banana' }).category).toBeTruthy();
  });

  it('does not re-validate untouched fields on update', () => {
    expect(validateTravelInfo({ featured: true }, { category: 'legacy-cat' })).toEqual({});
  });

  it('checks links, seo and image sources', () => {
    expect(validateTravelInfo({ ...form, links: [{ label: 'x', url: 'nope' }] })['links.0.url']).toBeTruthy();
    expect(validateTravelInfo({ ...form, seo: { canonicalUrl: 'x' } })['seo.canonicalUrl']).toBeTruthy();
    expect(validateTravelInfo({ ...form, heroImage: 'javascript:alert(1)' }).heroImage).toBeTruthy();
    expect(validateTravelInfo({ ...form, menuOrder: -3 }).menuOrder).toBeTruthy();
  });

  it('throws a 400 with field errors from the mapper', () => {
    const err = thrown(() => mapTravelInfoWrite({ ...form, title: '' }));
    expect(err.status).toBe(400);
    expect(err.details.fields.title).toBeTruthy();
  });
});

describe('travel info mapper: flatten', () => {
  it('round trips the document', () => {
    const row = { id: 'i1', ...mapTravelInfoWrite(form) };
    const flat = flattenTravelInfo(row);
    expect(flat.shortDescription).toBe('How to get a visa');
    expect(flat.heroImage.url).toBe('https://img.test/a.jpg');
    expect(flat.practicalInfo.applicableCountries).toEqual(['c1']);
    expect(flat.menuOrder).toBe(4);
    expect(flat.faqs).toHaveLength(1);
    expect(flat.seo.metaTitle).toBe('Nepal visa');
  });

  it('reads the legacy seed shape', () => {
    const flat = flattenTravelInfo({
      id: 'i2',
      title: 'Old',
      sections: [{ title: 'On arrival', body: 'Legacy body' }],
      practicalInfo: {},
      meta: { description: 'Legacy summary' },
      content: {},
    });
    expect(flat.sections[0].content).toBe('Legacy body');
    expect(flat.shortDescription).toBe('Legacy summary');
    expect(flat.seo.metaDescription).toBe('Legacy summary');
  });
});

describe('travel info hooks', () => {
  const db = (over = {}) => ({
    travelInfo: { findFirst: async () => over.clash || null },
    country: { findMany: async ({ where }) => (over.countries ?? where.id.in).map((id) => ({ id })) },
  });

  it('returns a 409 for a duplicate slug', async () => {
    const err = await beforeTravelInfoSave({ slug: 'a' }, null, null, db({ clash: { title: 'Other' } })).catch((e) => e);
    expect(err.status).toBe(409);
  });

  it('rejects unknown countries', async () => {
    const err = await beforeTravelInfoSave({ countryIds: ['c1', 'c2'] }, null, null, db({ countries: ['c1'] })).catch((e) => e);
    expect(err.status).toBe(400);
    expect(err.details.fields.countryIds).toBeTruthy();
  });

  it('passes valid data', async () => {
    await expect(beforeTravelInfoSave({ slug: 'a', countryIds: ['c1'] }, null, null, db())).resolves.toBeUndefined();
  });
});

describe('toTravelInfoCard', () => {
  it('keeps card fields and drops the guide body', () => {
    const card = toTravelInfoCard({
      id: 'g1',
      slug: 'nepal-visa-guide',
      title: 'Nepal Visa Guide',
      shortDescription: 'Visa basics.',
      category: 'visa',
      featured: true,
      heroImage: { url: '/uploads/visa.jpg', alt: 'Visa' },
      sections: [{ title: 'On arrival', content: 'Long' }],
      faqs: [{ question: 'Q', answer: 'A' }],
      translations: { fr: { title: 'Guide visa', shortDescription: 'Bases du visa.', sections: [{ title: 'long' }] } },
    });
    expect(card.sections).toBeUndefined();
    expect(card.faqs).toBeUndefined();
    expect(card).toMatchObject({ slug: 'nepal-visa-guide', featured: true, heroImage: { url: '/uploads/visa.jpg' } });
    expect(card.translations).toEqual({ fr: { title: 'Guide visa', shortDescription: 'Bases du visa.' } });
  });
});
