import { describe, it, expect } from 'vitest';
import {
  mapRegionWrite,
  flattenRegion,
  toAdminRegionForm,
  normalizeMonths,
  normalizeStatus,
  deepMerge,
} from './region.mapper.js';
import { beforeRegionSave, beforeRegionDelete } from './region.hooks.js';

const form = {
  name: 'Everest Region',
  slug: 'everest-region',
  countryId: 'c1',
  shortDescription: 'Home of the world’s highest peak',
  description: 'Long text',
  accessibility: 'challenging',
  altitude: { min: '2800', max: '8849' },
  coordinates: { lat: '27.98', lng: '86.92' },
  area: '1500',
  bestMonths: ['March', 'April', 'October'],
  topography: { terrain: ['Alpine'], ecosystems: [], geologicalFeatures: [] },
  culture: { ethnicGroups: ['Sherpa'] },
  wildlife: { mammals: ['Snow leopard'] },
  content: { overview: 'Overview', wildlife: 'Wildlife prose', tips: ['Acclimatise'] },
  meta: { seoTitle: 'Everest', keywords: ['everest'] },
  translations: { fr: { name: 'Région de l’Everest' } },
};

const field = (fn) => {
  try {
    fn();
  } catch (e) {
    return e;
  }
  return null;
};

describe('region mapper: write', () => {
  it('stores form-only fields under content.details and keeps flat keys for other modules', () => {
    const data = mapRegionWrite(form, null);
    expect(data.status).toBe('PUBLISHED');
    expect(data.content.shortDescription).toBe(form.shortDescription);
    expect(data.content.accessibility).toBe('challenging');
    expect(data.content.overview).toBe('Overview');
    expect(data.content.details.culture).toEqual({ ethnicGroups: ['Sherpa'] });
    expect(data.content.details.topography.terrain).toEqual(['Alpine']);
    // top-level form `wildlife` (object) must not clobber the long-form prose `content.wildlife`
    expect(data.content.wildlife).toBe('Wildlife prose');
    expect(data.content.details.wildlife).toEqual({ mammals: ['Snow leopard'] });
  });

  it('coerces numeric strings and normalises months', () => {
    const data = mapRegionWrite({ ...form, bestMonths: [3, 'apr', 'October', 'march'] }, null);
    expect(data.content.details.coordinates).toEqual({ lat: 27.98, lng: 86.92 });
    expect(data.content.details.area).toBe(1500);
    expect(data.content.bestMonths).toEqual(['March', 'April', 'October']);
  });

  it('saves how the photos look, keeps it on other edits and rejects unknown settings', () => {
    const existing = {
      name: 'Everest Region',
      slug: 'everest-region',
      countryId: 'c1',
      content: { overview: 'Hello', mediaDisplay: { photos: { layout: 'grid', columns: 4 } } },
    };
    const data = mapRegionWrite({ mediaDisplay: { photos: { layout: 'masonry' } } }, existing);
    expect(data.content.overview).toBe('Hello');
    expect(flattenRegion({ ...existing, ...data }).mediaDisplay.photos).toMatchObject({ layout: 'masonry', columns: 4 });
    const form = toAdminRegionForm({ ...existing, ...data });
    expect(form.mediaDisplay.photos.layout).toBe('masonry');
    expect(form.content.mediaDisplay).toBeUndefined();
    const other = mapRegionWrite({ area: 5, content: { mediaDisplay: { photos: { layout: 'spiral' } } } }, existing);
    expect(other.content.mediaDisplay).toEqual(existing.content.mediaDisplay);
    expect(() => mapRegionWrite({ mediaDisplay: { photos: { layout: 'spiral' } } }, existing)).toThrow(/display setting/);
  });

  it('never persists client-sent stats', () => {
    const data = mapRegionWrite({ ...form, content: { ...form.content, stats: { totalTreks: 99 } } }, null);
    expect(data.content.stats).toBeUndefined();
  });

  it('requires name, slug format and country on create', () => {
    const e = field(() => mapRegionWrite({ name: '', slug: 'Bad Slug', description: 'x' }, null));
    expect(e.status).toBe(400);
    expect(e.details.fields).toMatchObject({
      name: expect.any(String),
      slug: expect.any(String),
      countryId: expect.any(String),
    });
  });

  it('derives a slug from the name when none is sent', () => {
    const data = mapRegionWrite({ name: 'Mustang & Dolpo', countryId: 'c1' }, null);
    expect(data.slug).toBe('mustang-dolpo');
  });

  it('validates coordinates, altitude order, urls and SEO length', () => {
    const e = field(() =>
      mapRegionWrite(
        {
          ...form,
          coordinates: { lat: '120', lng: 'x' },
          altitude: { min: '5000', max: '3000' },
          videoUrl: 'youtube.com/x',
          externalLinks: { wikipedia: 'ftp://nope' },
          meta: { seoTitle: 'x'.repeat(130) },
        },
        null
      )
    );
    expect(Object.keys(e.details.fields).sort()).toEqual(
      ['altitude.max', 'coordinates.lat', 'coordinates.lng', 'externalLinks.wikipedia', 'meta.seoTitle', 'videoUrl'].sort()
    );
  });

  it('merges partial updates into stored content instead of overwriting', () => {
    const existing = {
      name: 'Everest Region',
      slug: 'everest-region',
      countryId: 'c1',
      content: {
        overview: 'Keep me',
        details: { culture: { ethnicGroups: ['Sherpa'], languages: ['Sherpa'] }, area: 10 },
      },
      meta: { seoTitle: 'Keep' },
      translations: { fr: { name: 'Everest', description: 'Garde' } },
    };
    const data = mapRegionWrite(
      { culture: { languages: ['Nepali'] }, translations: { fr: { name: 'Everest FR' } }, content: existing.content },
      existing
    );
    expect(data.content.overview).toBe('Keep me');
    expect(data.content.details.area).toBe(10);
    expect(data.content.details.culture).toEqual({ ethnicGroups: ['Sherpa'], languages: ['Nepali'] });
    expect(data.translations.fr).toEqual({ name: 'Everest FR', description: 'Garde' });
    expect(data.meta).toBeUndefined();
    expect(data.status).toBeUndefined();
  });

  it('does not re-validate old content on a simple visibility toggle', () => {
    const existing = {
      name: 'Old',
      slug: 'old',
      countryId: 'c1',
      content: { details: { coordinates: { lat: 999 } } },
    };
    const data = mapRegionWrite({ visible: false }, existing);
    expect(data.visible).toBe(false);
  });

  it('migrates legacy top-level content keys into details without losing them', () => {
    const existing = {
      name: 'Legacy',
      slug: 'legacy',
      countryId: 'c1',
      content: { videoUrl: 'https://x.test/v', tags: ['a'], shortDescription: 'S' },
    };
    const data = mapRegionWrite({ climate: 'Cold' }, existing);
    expect(data.content.videoUrl).toBeUndefined();
    expect(data.content.details).toMatchObject({ videoUrl: 'https://x.test/v', tags: ['a'] });
    expect(data.content.shortDescription).toBe('S');
  });

  it('rejects oversized documents', () => {
    const e = field(() => mapRegionWrite({ ...form, content: { overview: 'x'.repeat(700_000) } }, null));
    expect(e.status).toBe(413);
  });

  it('maps legacy status labels', () => {
    expect(normalizeStatus('active')).toBe('PUBLISHED');
    expect(normalizeStatus('draft')).toBe('DRAFT');
    expect(field(() => normalizeStatus('nope')).status).toBe(400);
  });
});

describe('region mapper: read', () => {
  it('flattens details, legacy keys, months and live counts', () => {
    const flat = flattenRegion({
      id: 'r1',
      name: 'Everest',
      countryName: 'Nepal',
      content: {
        shortDescription: 'Short',
        bestMonths: [3, 4],
        videoUrl: 'https://legacy.test',
        stats: { totalTreks: 99 },
        details: { culture: { ethnicGroups: ['Sherpa'] }, area: 12 },
      },
      country: { name: 'Nepal', slug: 'nepal' },
      _count: { treks: 4, tours: 2 },
    });
    expect(flat.shortDescription).toBe('Short');
    expect(flat.bestMonths).toEqual(['March', 'April']);
    expect(flat.videoUrl).toBe('https://legacy.test');
    expect(flat.culture).toEqual({ ethnicGroups: ['Sherpa'] });
    expect(flat.area).toBe(12);
    expect(flat.stats).toEqual({ totalTreks: 4, totalTours: 2 });
    expect(flat.countrySlug).toBe('nepal');
    expect(flat._count).toBeUndefined();
  });

  it('returns safe defaults for an empty row', () => {
    const flat = flattenRegion({ id: 'r', name: 'Empty', content: null });
    expect(flat.boundaries).toEqual([]);
    expect(flat.seasons).toEqual([]);
    expect(flat.altitude).toEqual({});
    expect(flat.accessibility).toBe('moderate');
  });

  it('keeps the edit form fields and drops the nested copy of those fields', () => {
    const formDoc = toAdminRegionForm({
      id: 'r1',
      name: 'Everest',
      slug: 'everest-region',
      countryId: 'c1',
      image: '/uploads/everest.jpg',
      gallery: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      content: {
        shortDescription: 'Short',
        description: 'Long',
        overview: 'Overview',
        wildlife: 'Wildlife prose',
        details: { area: 12, tags: ['Khumbu'] },
      },
      meta: { seoTitle: 'Everest' },
      translations: { fr: { name: 'Everest' } },
      status: 'PUBLISHED',
      visible: true,
      featured: true,
      country: { id: 'c1', name: 'Nepal', slug: 'nepal' },
    });
    expect(formDoc.shortDescription).toBe('Short');
    expect(formDoc.area).toBe(12);
    expect(formDoc.tags).toEqual(['Khumbu']);
    expect(formDoc.content).toEqual({ overview: 'Overview', wildlife: 'Wildlife prose' });
    expect(formDoc.content.details).toBeUndefined();
    expect(formDoc.stats).toBeUndefined();
    expect(formDoc.createdAt).toBeUndefined();
    expect(formDoc.translations.fr.name).toBe('Everest');
  });

  it('round-trips a saved form', () => {
    const data = mapRegionWrite(form, null);
    const flat = flattenRegion({ id: 'r1', ...data });
    expect(flat.coordinates).toEqual({ lat: 27.98, lng: 86.92 });
    expect(flat.culture.ethnicGroups).toEqual(['Sherpa']);
    expect(flat.wildlife).toEqual({ mammals: ['Snow leopard'] });
    expect(flat.content.wildlife).toBe('Wildlife prose');
    expect(flat.translations.fr.name).toBe('Région de l’Everest');
  });

  it('helpers', () => {
    expect(normalizeMonths(['Jan', 'dec', 13, 'Festival'])).toEqual(['January', 'December', 'Festival']);
    expect(deepMerge({ a: { b: 1, c: [1] } }, { a: { c: [2] } })).toEqual({ a: { b: 1, c: [2] } });
  });
});

describe('region hooks', () => {
  const db = (over = {}) => ({
    country: { findUnique: async ({ where }) => (where.id === 'c1' ? { name: 'Nepal' } : null) },
    region: { findFirst: async () => over.clash || null },
    trek: { count: async () => over.treks || 0 },
    tour: { count: async () => over.tours || 0 },
  });

  it('syncs countryName and rejects unknown countries', async () => {
    const data = { countryId: 'c1', slug: 'x' };
    await beforeRegionSave(data, null, null, db());
    expect(data.countryName).toBe('Nepal');
    const e = await beforeRegionSave({ countryId: 'zz' }, null, null, db()).catch((err) => err);
    expect(e.status).toBe(400);
  });

  it('returns a friendly 409 for a taken slug', async () => {
    const e = await beforeRegionSave({ slug: 'x' }, null, null, db({ clash: { name: 'Other' } })).catch((err) => err);
    expect(e.status).toBe(409);
    expect(e.message).toContain('Other');
  });

  it('blocks deleting a region that still has treks or tours', async () => {
    const e = await beforeRegionDelete({ id: 'r', name: 'Everest' }, null, db({ treks: 2, tours: 1 })).catch((err) => err);
    expect(e.status).toBe(409);
    expect(e.message).toContain('2 treks and 1 tour');
    await expect(beforeRegionDelete({ id: 'r', name: 'x' }, null, db())).resolves.toBeUndefined();
  });
});
