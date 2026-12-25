import { describe, expect, it } from 'vitest';
import { sanitizeStyleTab } from './travelStyleFill.service.js';

describe('sanitizeStyleTab', () => {
  it('keeps the style name, slug, and photos out of a basics draft', () => {
    expect(
      sanitizeStyleTab('basic', {
        name: 'Should stay out',
        slug: 'peak-climbing',
        heroImage: 'https://example.com/hero.jpg',
        status: 'PUBLISHED',
        icon: 'Mountain',
        category: 'adventure',
        tagline: 'Summit a Himalayan peak with expert guides',
        shortDescription: 'Technical mountain ascents with licensed guides.',
        longDescription: 'Peak climbing in Nepal is a guided ascent of a trekking peak.',
      })
    ).toEqual({
      category: 'Adventure',
      tagline: 'Summit a Himalayan peak with expert guides',
      description: 'Technical mountain ascents with licensed guides.',
      longDescription: 'Peak climbing in Nepal is a guided ascent of a trekking peak.',
    });
  });

  it('maps header, highlights, FAQs, and SEO onto the style form paths', () => {
    expect(
      sanitizeStyleTab('header', {
        heroTitle: 'Peak Climbing',
        heroSubtitle: 'Licensed guides on Nepal trekking peaks.',
        heroImage: 'https://example.com/banner.jpg',
      })
    ).toEqual({
      'hero.title': 'Peak Climbing',
      'hero.subtitle': 'Licensed guides on Nepal trekking peaks.',
    });

    expect(
      sanitizeStyleTab('highlights', {
        features: 'Licensed guides, Small groups',
        whyChooseTitle: 'Why choose Peak Climbing?',
        reasons: [{ title: 'Expert guides', description: 'Climb with a licensed guide.' }, { description: 'No title' }],
      })
    ).toEqual({
      features: ['Licensed guides', 'Small groups'],
      'whyChoose.title': 'Why choose Peak Climbing?',
      'whyChoose.reasons': [{ title: 'Expert guides', description: 'Climb with a licensed guide.' }],
    });

    expect(
      sanitizeStyleTab('faqs', {
        faqs: [{ question: 'Do I need a permit?', answer: 'Yes, peak permits are arranged before the climb.' }, { question: 'No answer' }],
      })
    ).toEqual({
      faqs: [{ question: 'Do I need a permit?', answer: 'Yes, peak permits are arranged before the climb.' }],
    });

    expect(
      sanitizeStyleTab('seo', {
        seoTitle: 'Peak Climbing in Nepal',
        keywords: 'peak climbing, Nepal',
        ogImage: 'https://example.com/share.jpg',
      })
    ).toEqual({
      'seo.metaTitle': 'Peak Climbing in Nepal',
      'seo.keywords': ['peak climbing', 'Nepal'],
    });
  });
});
