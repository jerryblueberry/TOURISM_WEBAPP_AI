import { describe, expect, it, vi } from 'vitest';
import { flattenBlog, mapBlogWrite, toBlogCard, validateBlog } from './blog.mapper.js';
import { beforeBlogSave } from './blog.hooks.js';
import { cleanSeoSuggestion, suggestSeo } from './blog.seo.js';

const NOW = new Date('2026-12-22T10:00:00Z');
const body = (over = {}) => ({
  title: 'Everest Base Camp packing list',
  slug: 'everest-base-camp-packing-list',
  category: 'gear',
  sections: [{ heading: 'Layers', body: 'Pack warm layers for cold mornings.' }],
  ...over,
});

describe('mapBlogWrite (create)', () => {
  it('maps a draft and derives reading time', () => {
    const data = mapBlogWrite(body({ status: 'DRAFT' }), null, NOW);
    expect(data).toMatchObject({ title: 'Everest Base Camp packing list', category: 'gear', status: 'DRAFT', visible: true, featured: false, readingMinutes: 1 });
    expect(data.content.sections).toHaveLength(1);
    expect(data.publishedAt).toBeUndefined();
  });

  it('stamps publishedAt when a post is created as published', () => {
    expect(mapBlogWrite(body({ status: 'PUBLISHED' }), null, NOW).publishedAt).toEqual(NOW);
  });

  it('collects every field error', () => {
    try {
      mapBlogWrite({ title: '', slug: 'Bad Slug', category: 'nope', tags: [], sections: [{ image: 'javascript:alert(1)', body: 'x' }] }, null, NOW);
      throw new Error('should have thrown');
    } catch (err) {
      expect(err.status).toBe(400);
      expect(Object.keys(err.details.fields)).toEqual(expect.arrayContaining(['title', 'slug', 'category', 'sections.0.image']));
    }
  });

  it('will not publish an empty article', () => {
    expect(() => mapBlogWrite(body({ status: 'PUBLISHED', sections: [{ heading: 'Only a heading' }] }), null, NOW)).toThrow(/content before publishing/i);
  });

  it('cleans tags, sections and related ids', () => {
    const data = mapBlogWrite(
      body({ tags: ['Gear ', 'gear', 'Packing'], relatedTrekIds: ['a', 'a', 'b'], sections: [{ heading: ' H ', body: ' text ', bullets: ['one', ''] }, {}] }),
      null,
      NOW
    );
    expect(data.tags).toEqual(['gear', 'packing']);
    expect(data.relatedTrekIds).toEqual(['a', 'b']);
    expect(data.content.sections).toEqual([{ heading: 'H', body: 'text', bullets: ['one'], image: '', imageAlt: '' }]);
  });
});

describe('mapBlogWrite (update)', () => {
  const existing = { id: 'p1', title: 'T', slug: 't', category: 'gear', status: 'DRAFT', content: { sections: [{ heading: 'A', body: 'Body text here.', bullets: [], image: '', imageAlt: '' }], faqs: [] }, meta: { seoTitle: 'x' }, translations: { fr: { title: 'Titre' } } };

  it('saves how the photos look, keeps it on other edits and rejects unknown settings', () => {
    const post = { ...existing, content: { ...existing.content, mediaDisplay: { photos: { layout: 'grid', columns: 4 } } } };
    const data = mapBlogWrite({ mediaDisplay: { photos: { layout: 'masonry' } } }, post, NOW);
    expect(data.content.sections).toEqual(existing.content.sections);
    expect(flattenBlog({ ...post, ...data }).mediaDisplay.photos).toMatchObject({ layout: 'masonry', columns: 4 });
    expect(mapBlogWrite({ faqs: [] }, post, NOW).content.mediaDisplay).toEqual(post.content.mediaDisplay);
    expect(() => mapBlogWrite({ mediaDisplay: { photos: { layout: 'spiral' } } }, post, NOW)).toThrow();
  });

  it('only returns what was sent', () => {
    expect(mapBlogWrite({ visible: false }, existing, NOW)).toEqual({ visible: false });
    expect(mapBlogWrite({ featured: true }, existing, NOW)).toEqual({ featured: true });
  });

  it('sets publishedAt the first time a post goes live and keeps it after', () => {
    expect(mapBlogWrite({ status: 'PUBLISHED' }, existing, NOW).publishedAt).toEqual(NOW);
    const live = { ...existing, status: 'PUBLISHED', publishedAt: new Date('2026-01-01') };
    expect(mapBlogWrite({ title: 'New' }, live, NOW).publishedAt).toBeUndefined();
  });

  it('publishing needs content already saved or sent', () => {
    expect(() => mapBlogWrite({ status: 'PUBLISHED' }, { ...existing, content: {} }, NOW)).toThrow(/content before publishing/i);
  });

  it('scheduling needs a future date', () => {
    expect(() => mapBlogWrite({ status: 'SCHEDULED' }, existing, NOW)).toThrow(/date and time/i);
    expect(() => mapBlogWrite({ status: 'SCHEDULED', publishedAt: '2026-01-01T00:00:00Z' }, existing, NOW)).toThrow(/future/i);
    const ok = mapBlogWrite({ status: 'SCHEDULED', publishedAt: '2027-01-01T08:00:00Z' }, existing, NOW);
    expect(ok.status).toBe('SCHEDULED');
    expect(ok.publishedAt).toEqual(new Date('2027-01-01T08:00:00Z'));
  });

  it('keeps unrelated seo meta keys and merges translations', () => {
    const data = mapBlogWrite({ seo: { metaTitle: 'Custom', keywords: ['a'] }, translations: { fr: { excerpt: 'Résumé' } } }, existing, NOW);
    expect(data.meta).toMatchObject({ seoTitle: 'Custom', keywords: ['a'] });
    expect(data.translations).toEqual({ fr: { excerpt: 'Résumé' } });
  });

  it('recomputes reading time when the text changes', () => {
    const long = Array.from({ length: 1000 }, () => 'word').join(' ');
    expect(mapBlogWrite({ sections: [{ heading: 'Long', body: long }] }, existing, NOW).readingMinutes).toBe(5);
  });
});

describe('validateBlog', () => {
  it('does not validate untouched fields on update', () => {
    expect(validateBlog({ visible: true }, { id: 'p', status: 'DRAFT', content: {} }, NOW)).toEqual({});
  });
});

describe('flattenBlog', () => {
  it('flattens buckets and exposes effective SEO with automatic fallbacks', () => {
    const doc = flattenBlog({
      id: 'p1',
      title: 'Best time to trek in Nepal',
      slug: 'best-time',
      category: 'planning',
      tags: ['nepal'],
      excerpt: 'Spring and autumn are the classic trekking seasons, with stable weather and clear mountain views.',
      featuredImage: '/uploads/blog/x.webp',
      content: { sections: [{ heading: 'Spring', body: 'Rhododendrons bloom.' }], faqs: [], featuredImageAlt: 'Peaks' },
      meta: { seoTitle: '', keywords: [] },
    });
    expect(doc.featuredImageAlt).toBe('Peaks');
    expect(doc.seo.metaTitle).toBe('');
    expect(doc.seoEffective.metaTitle).toBe('Best time to trek in Nepal');
    expect(doc.seoEffective.metaDescription.length).toBeGreaterThan(40);
    expect(doc.seoEffective.ogImage).toBe('/uploads/blog/x.webp');
    expect(doc.seoEffective.keywords).toContain('nepal');
  });

  it('prefers what the editor typed', () => {
    const doc = flattenBlog({ title: 'T', content: {}, meta: { seoTitle: 'Typed title', seoDescription: 'Typed description', keywords: ['k'] } });
    expect(doc.seoEffective).toMatchObject({ metaTitle: 'Typed title', metaDescription: 'Typed description', keywords: ['k'] });
  });
});

describe('beforeBlogSave', () => {
  it('rejects a slug already used by another post', async () => {
    const db = { blog: { findFirst: vi.fn().mockResolvedValue({ title: 'Other' }) } };
    await expect(beforeBlogSave({ slug: 'dup' }, null, null, db)).rejects.toMatchObject({ status: 409 });
  });

  it('rejects related treks that do not exist', async () => {
    const db = { blog: { findFirst: vi.fn() }, trek: { findMany: vi.fn().mockResolvedValue([{ id: 'a' }]) } };
    await expect(beforeBlogSave({ relatedTrekIds: ['a', 'b'] }, { id: 'p', slug: 's' }, null, db)).rejects.toMatchObject({ status: 400 });
  });
});

describe('AI SEO suggestions', () => {
  it('clamps model output to the field limits', () => {
    const out = cleanSeoSuggestion({ metaTitle: 'x'.repeat(200), metaDescription: 'word '.repeat(100), keywords: ['A', 'a', 'b'], tags: ['Trek'] });
    expect(out.metaTitle.length).toBeLessThanOrEqual(60);
    expect(out.metaDescription.length).toBeLessThanOrEqual(160);
    expect(out.keywords).toEqual(['a', 'b']);
    expect(out.tags).toEqual(['trek']);
  });

  it('uses the model answer when it is valid', async () => {
    const invoke = vi.fn().mockResolvedValue('```json\n{"metaTitle":"Packing list for Everest","metaDescription":"A practical guide to what to pack for the Everest Base Camp trek, from layers to boots.","excerpt":"What to pack.","keywords":["everest packing list"],"tags":["gear"]}\n```');
    const res = await suggestSeo({ title: 'Packing', sections: [] }, { invoke });
    expect(res.source).toBe('ai');
    expect(res.suggestion.metaTitle).toBe('Packing list for Everest');
  });

  it('falls back to automatic values when the model fails', async () => {
    const invoke = vi.fn().mockRejectedValue(new Error('rate limited'));
    const res = await suggestSeo({ title: 'Best time to trek', excerpt: 'Spring and autumn are the best seasons to trek in Nepal for clear views.', sections: [] }, { invoke });
    expect(res.source).toBe('auto');
    expect(res.suggestion.metaTitle).toBe('Best time to trek');
  });
});

describe('toBlogCard', () => {
  it('keeps card fields and drops the article body', () => {
    const card = toBlogCard({
      id: 'p1',
      slug: 'packing',
      title: 'Packing',
      excerpt: 'What to bring.',
      category: 'gear',
      featuredImage: '/uploads/pack.jpg',
      featuredImageAlt: 'Boots',
      readingMinutes: 3,
      publishedAt: '2026-12-05',
      updatedAt: '2026-12-06',
      featured: true,
      sections: [{ heading: 'Layers', body: 'Long article' }],
      faqs: [{ question: 'Q', answer: 'A' }],
      seo: { noindex: false, metaTitle: 'SEO' },
      translations: { fr: { title: 'Bagages', excerpt: 'Quoi emporter.', sections: [{ body: 'long' }] } },
    });
    expect(card.sections).toBeUndefined();
    expect(card.faqs).toBeUndefined();
    expect(card).toMatchObject({ id: 'p1', slug: 'packing', featuredImageAlt: 'Boots', featured: true });
    expect(card.translations).toEqual({ fr: { title: 'Bagages', excerpt: 'Quoi emporter.' } });
  });
});
