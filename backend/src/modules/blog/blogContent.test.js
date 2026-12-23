import { describe, expect, it } from 'vitest';
import { analyzeSeo, autoSeo, blogSlug, clip, countWords, effectiveSeo, readingMinutes } from '@tourism/shared';

describe('text helpers', () => {
  it('slugifies with accents removed', () => {
    expect(blogSlug('Thé & Café: Népal 2026!')).toBe('the-cafe-nepal-2026');
  });

  it('clips at a word boundary and only adds an ellipsis when cutting', () => {
    expect(clip('Short text', 50)).toBe('Short text');
    const out = clip('The quick brown fox jumps over the lazy dog near the river bank', 30);
    expect(out.length).toBeLessThanOrEqual(30);
    expect(out.endsWith('…')).toBe(true);
    expect(out).not.toMatch(/\s…$/);
  });

  it('counts words and reading time', () => {
    expect(countWords('  one two   three ')).toBe(3);
    expect(readingMinutes(0)).toBe(1);
    expect(readingMinutes(441)).toBe(3);
  });
});

describe('autoSeo', () => {
  const post = {
    title: 'Altitude sickness on the Everest trek: how to prevent it',
    category: 'safety',
    tags: ['altitude', 'everest'],
    excerpt: 'Acute mountain sickness is the main health risk above 3,000 metres. Here is how to acclimatise safely.',
    featuredImage: '/uploads/blog/ams.webp',
    sections: [
      { heading: 'Climb slowly', body: 'Ascend slowly and sleep low. Acclimatisation days matter. Acclimatisation protects you.' },
    ],
  };

  it('builds title, description, keywords and image from the content', () => {
    const seo = autoSeo(post);
    expect(seo.metaTitle.length).toBeLessThanOrEqual(60);
    expect(seo.metaDescription.length).toBeLessThanOrEqual(160);
    expect(seo.keywords.slice(0, 3)).toEqual(['altitude', 'everest', 'health & safety']);
    expect(seo.keywords).toContain('acclimatisation');
    expect(seo.ogImage).toBe('/uploads/blog/ams.webp');
  });

  it('effectiveSeo prefers the editor and falls back per field', () => {
    const seo = effectiveSeo({ ...post, seo: { metaTitle: 'My title', metaDescription: '', keywords: [] } });
    expect(seo.metaTitle).toBe('My title');
    expect(seo.metaDescription).toBe(autoSeo(post).metaDescription);
  });
});

describe('analyzeSeo', () => {
  it('scores a thin post low and a complete one high', () => {
    const thin = analyzeSeo({ title: 'Hi', sections: [] });
    expect(thin.score).toBeLessThan(40);
    expect(thin.checks.find((c) => c.id === 'length').status).toBe('bad');

    const body = Array.from({ length: 700 }, (_, i) => `trek${i % 7}`).join(' ');
    const full = analyzeSeo({
      title: 'Everest Base Camp trek packing list guide',
      slug: 'everest-base-camp-packing-list',
      excerpt: 'Everything you need to pack for the Everest Base Camp trek, from base layers and sleeping bags to boots and first aid.',
      category: 'gear',
      tags: ['everest base camp'],
      featuredImage: '/x.webp',
      featuredImageAlt: 'Trekkers on the trail',
      relatedTrekIds: ['t1'],
      sections: [
        { heading: 'Layers', body: `Everest Base Camp layers. ${body}`, imageAlt: '' },
        { heading: 'Boots', body: 'Boots matter.' },
        { heading: 'Extras', body: 'Extras help.' },
      ],
      faqs: [
        { question: 'Q1?', answer: 'A1' },
        { question: 'Q2?', answer: 'A2' },
      ],
      seo: { keywords: ['everest base camp'] },
    });
    expect(full.score).toBeGreaterThanOrEqual(85);
    expect(full.readingMinutes).toBeGreaterThanOrEqual(3);
  });
});
