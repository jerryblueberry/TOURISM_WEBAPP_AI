import { describe, expect, it } from 'vitest';
import { sanitizeRegionTab } from './regionFill.service.js';

describe('sanitizeRegionTab', () => {
  it('keeps the region name, country, slug, and media out of a basics draft', () => {
    expect(
      sanitizeRegionTab('basic', {
        name: 'Should stay out',
        slug: 'everest-region',
        countryId: 'abc',
        image: 'https://example.com/hero.jpg',
        videoUrl: 'https://example.com/video',
        panoramaUrl: 'https://example.com/pano',
        tags: 'Sherpa culture, Everest',
        shortDescription: 'High valleys under Everest.',
        description: 'The Everest region is Nepal’s best-known trekking area.',
      })
    ).toEqual({
      tags: ['Sherpa culture', 'Everest'],
      shortDescription: 'High valleys under Everest.',
      description: 'The Everest region is Nepal’s best-known trekking area.',
    });
  });

  it('maps geography, access, and climate onto the region form paths', () => {
    expect(
      sanitizeRegionTab('geography', {
        latitude: 27.9881,
        longitude: '86.9250',
        areaKm2: '1,148',
        altitudeMinM: 2800,
        altitudeMaxM: 8849,
        terrain: ['Alpine ridges'],
      })
    ).toMatchObject({
      'coordinates.lat': 27.9881,
      'coordinates.lng': 86.925,
      area: 1148,
      'altitude.min': 2800,
      'altitude.max': 8849,
      'topography.terrain': ['Alpine ridges'],
    });

    expect(
      sanitizeRegionTab('access', {
        accessibility: 'Challenging',
        roadAccess: 'None',
        fromCapital: '35 min flight to Lukla',
        accessPoints: [{ name: 'Lukla Airport', type: 'airport', description: 'Main gateway' }, { type: 'Roadhead' }],
      })
    ).toMatchObject({
      accessibility: 'challenging',
      roadAccess: 'none',
      'travelTime.fromCapital': '35 min flight to Lukla',
      accessPoints: [{ name: 'Lukla Airport', type: 'Airport', description: 'Main gateway' }],
    });

    expect(
      sanitizeRegionTab('climate', {
        bestMonths: ['march', 'October', 'nope'],
        climate: 'Alpine, with a summer monsoon.',
        temperatures: { spring: { minC: 2, maxC: 12 } },
        snowMonths: ['december', 'January'],
      })
    ).toMatchObject({
      climate: 'Alpine, with a summer monsoon.',
      bestMonths: ['March', 'October'],
      'weather.temperature.spring.min': 2,
      'weather.temperature.spring.max': 12,
      'weather.snowfall.months': ['December', 'January'],
    });
  });

  it('keeps SEO copy and drops links, status, and invented URLs', () => {
    expect(
      sanitizeRegionTab('seo', {
        seoTitle: 'Everest Region Trekking',
        keywords: 'Everest trek, Khumbu',
        canonicalUrl: 'https://example.com/everest',
        officialWebsite: 'https://example.com',
        wikipedia: 'https://en.wikipedia.org/wiki/Khumbu',
      })
    ).toEqual({
      'meta.seoTitle': 'Everest Region Trekking',
      'meta.keywords': ['Everest trek', 'Khumbu'],
    });
  });
});
