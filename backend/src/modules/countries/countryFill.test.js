import { describe, expect, it } from 'vitest';
import { sanitizeCountryTab } from './countryFill.service.js';

describe('sanitizeCountryTab', () => {
  it('keeps the country name, slug, and media out of a basics draft', () => {
    expect(
      sanitizeCountryTab('basic', {
        name: 'Should stay out',
        slug: 'nepal',
        image: 'https://example.com/hero.jpg',
        videoUrl: 'https://example.com/video',
        code: 'npl',
        flag: '🇳🇵',
        shortDescription: 'Himalayan trekking country.',
        description: 'Nepal sits between India and China.',
      })
    ).toEqual({
      code: 'NPL',
      flag: '🇳🇵',
      shortDescription: 'Himalayan trekking country.',
      description: 'Nepal sits between India and China.',
    });
  });

  it('maps geography and travel onto the country form paths', () => {
    expect(
      sanitizeCountryTab('geographic', {
        capital: 'Kathmandu',
        continent: 'asia',
        areaKm2: '147,181',
        population: 30000000,
        latitude: 28.3949,
        longitude: 84.124,
        highestPeak: 'Mount Everest',
        highestElevationM: 8849,
        borders: ['India', 'China'],
      })
    ).toMatchObject({
      capital: 'Kathmandu',
      continent: 'Asia',
      area: 147181,
      population: 30000000,
      'coordinates.lat': 28.3949,
      'topography.highestPeak': 'Mount Everest',
      borders: ['India', 'China'],
    });

    expect(
      sanitizeCountryTab('travel', {
        currency: 'Nepalese Rupee',
        internetTLD: 'np',
        drivingSide: 'Left',
        languages: ['Nepali'],
        visaRequired: 'yes',
        visaTypes: [{ type: 'Tourist', duration: '30 days', cost: 'USD 50' }, { duration: 'no type' }],
      })
    ).toMatchObject({
      internetTLD: '.np',
      drivingSide: 'left',
      language: ['Nepali'],
      visaRequired: true,
      visaTypes: [{ type: 'Tourist', duration: '30 days', cost: 'USD 50' }],
    });
  });

  it('keeps climate months and drops SEO links', () => {
    expect(sanitizeCountryTab('climate', { bestMonths: ['march', 'October', 'nope'], climate: 'Varies by altitude.' })).toEqual({
      climate: 'Varies by altitude.',
      bestMonths: ['March', 'October'],
    });

    expect(
      sanitizeCountryTab('seo', {
        seoTitle: 'Nepal Trekking',
        keywords: 'Nepal trek, Himalaya',
        canonicalUrl: 'https://example.com/nepal',
        tags: ['himalaya'],
      })
    ).toEqual({
      'meta.seoTitle': 'Nepal Trekking',
      'meta.keywords': ['Nepal trek', 'Himalaya'],
      tags: ['himalaya'],
    });
  });
});
