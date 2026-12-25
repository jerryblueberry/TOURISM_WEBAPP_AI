import { describe, expect, it } from 'vitest';
import { sanitizeTourTab } from './tourFill.service.js';

const catalog = {
  countries: [{ id: 'c-np', name: 'Nepal', slug: 'nepal' }],
  regions: [{ id: 'r-ktm', name: 'Kathmandu Valley', slug: 'kathmandu-valley', countryId: 'c-np' }],
  treks: [{ id: 't-pk', title: 'Ghorepani Poon Hill Trek', slug: 'ghorepani-poon-hill-trek', regionId: 'r-ann', countryId: 'c-np' }],
  styles: [{ slug: 'cultural-tours', name: 'Cultural Tours' }],
};

describe('sanitizeTourTab', () => {
  it('keeps the title, slug, photo, and status out of a basics draft', () => {
    expect(
      sanitizeTourTab('basic', {
        title: 'Should stay out',
        slug: 'kathmandu-cultural-tour',
        heroImage: 'https://example.com/hero.jpg',
        status: 'PUBLISHED',
        type: 'Cultural tour',
        subtitle: 'Temples and old squares',
        shortDescription: 'A gentle day among Kathmandu shrines.',
        longDescription: 'Walk through Durbar Square, Swayambhunath, and a local market.',
      })
    ).toEqual({
      type: 'cultural',
      subtitle: 'Temples and old squares',
      description: 'A gentle day among Kathmandu shrines.',
      longDescription: 'Walk through Durbar Square, Swayambhunath, and a local market.',
    });
  });

  it('maps catalogue places and styles onto the location tab', () => {
    expect(
      sanitizeTourTab(
        'location',
        {
          countryName: 'Nepal',
          regionName: 'Kathmandu Valley',
          destination: 'Kathmandu',
          travelStyles: ['Cultural Tours', 'Unknown'],
          countryId: 'should-not-trust',
        },
        catalog
      )
    ).toEqual({
      countryId: 'c-np',
      regionId: 'r-ktm',
      destination: 'Kathmandu',
      travelStyles: ['cultural-tours'],
    });
  });

  it('writes price, duration, and SEO into the tour form paths', () => {
    expect(
      sanitizeTourTab('pricing', {
        priceFrom: 189.6,
        currency: 'usd',
        pricePer: 'person',
        discount: 140,
        durationDays: '3',
        durationNights: 2,
        difficulty: 'easy',
        groupSizeMin: 2,
        groupSizeMax: 1,
        bestTime: 'March to May',
      })
    ).toEqual({
      'price.amount': 190,
      'price.currency': 'USD',
      'price.pricePer': 'person',
      'duration.days': 3,
      'duration.nights': 2,
      difficulty: 'Easy',
      'groupSize.min': 2,
      bestTime: ['March to May'],
    });

    expect(
      sanitizeTourTab('seo', {
        seoTitle: 'Kathmandu Cultural Tour',
        keywords: 'Kathmandu tour, Nepal culture',
        canonicalUrl: 'https://example.com/tour',
        ogImage: 'https://example.com/share.jpg',
      })
    ).toEqual({
      'seo.metaTitle': 'Kathmandu Cultural Tour',
      'seo.keywords': ['Kathmandu tour', 'Nepal culture'],
    });
  });
});
