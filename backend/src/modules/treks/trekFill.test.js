import { describe, expect, it } from 'vitest';
import { parseFillJson, placeFromTitle, sanitizeTab } from './trekFill.service.js';

const catalog = {
  countries: [{ id: 'c-np', name: 'Nepal', slug: 'nepal' }],
  regions: [{ id: 'r-ev', name: 'Everest Region', slug: 'everest', countryId: 'c-np' }],
  styles: [{ slug: 'teahouse', name: 'Teahouse trek' }],
};

describe('sanitizeTab', () => {
  it('maps catalogue names and drops fields the basics tab does not own', () => {
    const fields = sanitizeTab(
      'basic',
      {
        title: 'Should stay out',
        countryName: 'Nepal',
        regionName: 'Everest',
        difficulty: 'challenging',
        subtitle: '14 days',
        overview: 'Walk to base camp.',
        travelStyles: ['Teahouse trek', 'Unknown style'],
        featuredImage: 'https://example.com/photo.jpg',
        status: 'PUBLISHED',
      },
      catalog
    );

    expect(fields).toEqual({
      countryId: 'c-np',
      regionId: 'r-ev',
      difficulty: 'CHALLENGING',
      subtitle: '14 days',
      overview: 'Walk to base camp.',
      travelStyles: ['teahouse'],
    });
  });

  it('keeps fact numbers in range and month names the form understands', () => {
    const fields = sanitizeTab(
      'facts',
      {
        durationDays: '14',
        maxAltitudeM: 5545,
        altitudeGainM: 99999,
        groupSizeMin: 2,
        groupSizeMax: 1,
        bestMonths: ['march', 10, 'nope'],
        startPoint: 'Lukla',
      },
      catalog
    );

    expect(fields.durationDays).toBe(14);
    expect(fields.maxAltitudeM).toBe(5545);
    expect(fields.altitudeGainM).toBeUndefined();
    expect(fields.groupSizeMax).toBeUndefined();
    expect(fields.bestMonths).toEqual(['March', 'October']);
    expect(fields.startPoint).toBe('Lukla');
  });

  it('writes pricing and FAQ into the form paths', () => {
    expect(
      sanitizeTab('pricing', { priceFrom: 1290.4, currency: 'usd', priceIncludes: ['Guide', ''], priceNotes: 'Draft' }, catalog)
    ).toEqual({
      priceFrom: 1290,
      currency: 'USD',
      'pricing.priceIncludes': ['Guide'],
      'pricing.priceNotes': 'Draft',
    });

    expect(
      sanitizeTab('content', { highlights: ['Kala Patthar'], faq: [{ question: 'How hard?', answer: 'Challenging.' }, { question: 'No answer' }] }, catalog)
    ).toEqual({
      'content.highlights': ['Kala Patthar'],
      'content.faq': [{ question: 'How hard?', answer: 'Challenging.' }],
    });

    expect(sanitizeTab('seo', { seoTitle: 'Everest Base Camp Trek', keywords: 'Everest trek, Nepal, base camp' }, catalog)).toEqual({
      'meta.seoTitle': 'Everest Base Camp Trek',
      'meta.keywords': ['Everest trek', 'Nepal', 'base camp'],
    });
  });

  it('maps more-details and itinerary drafts onto the form paths', () => {
    expect(
      sanitizeTab(
        'transport',
        {
          pickUpPoint: 'Kathmandu hotel',
          dropOffPoint: 'Kathmandu hotel',
          travelTime: '7 hours by jeep',
          vehicleTypes: ['Jeep'],
          guideIncluded: 'yes',
          porterIncluded: true,
          guideRatio: '1 guide per 6 trekkers',
          photo: 'https://example.com/x.jpg',
        },
        catalog
      )
    ).toEqual({
      'transportation.startLocation': 'Kathmandu hotel',
      'transportation.endLocation': 'Kathmandu hotel',
      'transportation.duration': '7 hours by jeep',
      'transportation.vehicle': ['Jeep'],
      'guide.included': true,
      'guide.porterIncluded': true,
      'guide.ratio': '1 guide per 6 trekkers',
    });

    expect(
      sanitizeTab(
        'days',
        {
          days: [
            { title: 'Drive to Syabrubesi', altitudeM: 1500, distanceKm: 7.25, accommodation: 'Teahouse', meals: 'Dinner', description: 'Drive north.' },
            { title: '', description: 'Dropped' },
          ],
        },
        catalog
      ).days
    ).toEqual([
      {
        title: 'Drive to Syabrubesi',
        altitude: 1500,
        distanceKm: 7.3,
        accommodation: 'Teahouse',
        meals: 'Dinner',
        description: 'Drive north.',
      },
    ]);
  });

  it('reads a draft that used N/A for an empty age', () => {
    expect(parseFillJson('{"minimumAge":N/A,"maximumAge":65}')).toEqual({ minimumAge: null, maximumAge: 65 });
  });

  it('reads a draft with a line break inside a string', () => {
    expect(parseFillJson('{"guideLanguages":["English",\n"Nepali"]}')).toEqual({ guideLanguages: ['English', 'Nepali'] });
  });

  it('reads profile numbers written with a unit', () => {
    expect(sanitizeTab('profile', { totalDistanceKm: '70 km', walkingHoursPerDay: '6 hours', minimumAge: '12+' }, catalog)).toEqual({
      totalDistance: 70,
      averageWalkingHours: 6,
      'ageRestriction.min': 12,
    });
  });

  it('reads the region from a trek title when only one catalogue region matches', () => {
    expect(placeFromTitle('Everest Base Camp Trek', catalog)).toEqual(catalog.regions[0]);
    expect(placeFromTitle('Quiet ridge walk', catalog)).toBeNull();
  });
});
