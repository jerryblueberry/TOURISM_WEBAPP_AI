import { describe, it, expect, vi } from 'vitest';
import {
  PAGE_CHECKS,
  SEO_MANUAL_TASKS,
  analyseRobots,
  evaluatePages,
  groupForPath,
  parseSitemapUrls,
  seoScore,
  summariseChecks,
} from '@tourism/shared';
import { parseSeoTaskInput, saveSeoTask } from './seoChecklist.js';

const good = (over = {}) => ({
  status: 200,
  title: 'Langtang Valley Trek: 10 days from Kathmandu',
  description: 'A 10 day trek through the Langtang valley with Tamang culture, yak cheese and views of Langtang Lirung. Fixed price, local guides.',
  h1Count: 1,
  canonical: 'http://site/nepal/langtang-region/langtang-valley-trek',
  jsonLdTypes: ['TouristTrip'],
  ogImage: 'http://img/x.jpg',
  noindex: false,
  imagesWithoutAlt: 0,
  ...over,
});
const page = (path, over) => ({ path, facts: good({ canonical: `http://site${path}`, ...over }) });
const issuesOf = (results, path) => results.find((r) => r.path === path).issues.map((i) => i.checkId);

describe('groupForPath', () => {
  it('sorts paths into the kinds of page', () => {
    expect(groupForPath('/')).toBe('home');
    expect(groupForPath('/treks')).toBe('main');
    expect(groupForPath('/about/team')).toBe('main');
    expect(groupForPath('/nepal')).toBe('country');
    expect(groupForPath('/nepal/everest-region')).toBe('region');
    expect(groupForPath('/nepal/everest-region/everest-classic-trek')).toBe('trek');
    expect(groupForPath('/blog/best-time')).toBe('blog');
    expect(groupForPath('/travel-info/visas')).toBe('other');
  });
});

describe('page checks', () => {
  it('a healthy page has no issues and scores 100', () => {
    const r = evaluatePages([page('/nepal/a/b')]);
    expect(r[0].issues).toEqual([]);
    expect(r[0].level).toBe('pass');
    expect(seoScore(r)).toBe(100);
  });
  it('flags missing and badly sized titles and descriptions', () => {
    const r = evaluatePages([
      page('/a/b/c', { title: '' }),
      page('/a/b/d', { title: 'x'.repeat(75), description: 'x'.repeat(200) }),
      page('/a/b/e', { title: 'Short', description: 'Too short' }),
    ]);
    expect(issuesOf(r, '/a/b/c')).toContain('title');
    expect(r[0].level).toBe('fail');
    expect(r[1].issues.map((i) => i.message).join(' ')).toMatch(/75 characters/);
    expect(issuesOf(r, '/a/b/d')).toContain('description');
    expect(r[2].level).toBe('warn');
  });
  it('finds pages that share a title or description', () => {
    const r = evaluatePages([page('/a/b/c', { title: 'Same title for two pages here' }), page('/a/b/d', { title: 'same TITLE for two pages here' })]);
    expect(issuesOf(r, '/a/b/c')).toContain('title-unique');
    expect(issuesOf(r, '/a/b/d')).toContain('description-unique');
  });
  it('wants exactly one H1', () => {
    const r = evaluatePages([page('/x', { h1Count: 0 }), page('/y', { h1Count: 3 })]);
    expect(r[0].issues.find((i) => i.checkId === 'h1').level).toBe('fail');
    expect(r[1].issues.find((i) => i.checkId === 'h1').level).toBe('warn');
  });
  it('canonical must exist and point at the page itself', () => {
    const r = evaluatePages([page('/x', { canonical: '' }), page('/y', { canonical: 'http://site/other' }), page('/z', { canonical: 'http://site/z/' })]);
    expect(issuesOf(r, '/x')).toContain('canonical');
    expect(issuesOf(r, '/y')).toContain('canonical');
    expect(issuesOf(r, '/z')).not.toContain('canonical');
  });
  it('only asks for structured data on content pages', () => {
    const r = evaluatePages([page('/nepal/a/b', { jsonLdTypes: [] }), page('/contact', { jsonLdTypes: [] })]);
    expect(issuesOf(r, '/nepal/a/b')).toContain('structured-data');
    expect(issuesOf(r, '/contact')).not.toContain('structured-data');
  });
  it('flags noindex, missing share image, alt text and error pages', () => {
    const r = evaluatePages([page('/p', { noindex: true, ogImage: '', imagesWithoutAlt: 2 }), page('/q', { status: 500 })]);
    expect(issuesOf(r, '/p')).toEqual(expect.arrayContaining(['indexable', 'share-image', 'alt']));
    expect(issuesOf(r, '/q')).toContain('loads');
  });
  it('summarises per check with the affected pages', () => {
    const r = evaluatePages([page('/a/b/c', { h1Count: 2 }), page('/a/b/d')]);
    const h1 = summariseChecks(r).find((c) => c.id === 'h1');
    expect(h1).toMatchObject({ total: 2, pass: 1, warn: 1, fail: 0, level: 'warn' });
    expect(h1.affected[0].path).toBe('/a/b/c');
    expect(summariseChecks(r)).toHaveLength(PAGE_CHECKS.length);
  });
  it('check ids are unique', () => {
    expect(new Set(PAGE_CHECKS.map((c) => c.id)).size).toBe(PAGE_CHECKS.length);
    expect(new Set(SEO_MANUAL_TASKS.map((c) => c.id)).size).toBe(SEO_MANUAL_TASKS.length);
  });
});

describe('robots and sitemap helpers', () => {
  it('detects a site blocked for everyone', () => {
    expect(analyseRobots('User-Agent: *\nDisallow: /\nSitemap: x').blocksAll).toBe(true);
    expect(analyseRobots('User-Agent: *\nAllow: /\nDisallow: /admin/\nSitemap: x')).toEqual({ blocksAll: false, hasSitemap: true });
    expect(analyseRobots('User-agent: Bot\nDisallow: /\nUser-agent: *\nAllow: /').blocksAll).toBe(false);
  });
  it('reads the urls of a sitemap', () => {
    expect(parseSitemapUrls('<urlset><url><loc>http://a/</loc></url><url><loc> http://a/b </loc></url></urlset>')).toEqual(['http://a/', 'http://a/b']);
  });
});

describe('saved ticks', () => {
  const db = (features) => ({
    companySettings: {
      findUnique: vi.fn(async () => ({ id: 'company', features })),
      update: vi.fn(async ({ data }) => ({ id: 'company', features: data.features })),
    },
  });
  const fixed = () => new Date('2026-12-22T10:00:00.000Z');

  it('rejects unknown items', () => {
    expect(() => parseSeoTaskInput({ id: 'nope', done: true })).toThrow(/unknown/i);
  });
  it('ticks an item and keeps the other features', async () => {
    const { seoChecklist, company } = await saveSeoTask({ id: 'search-console', done: true }, db({ chat: true }), fixed);
    expect(seoChecklist).toEqual({ 'search-console': '2026-12-22T10:00:00.000Z' });
    expect(company.features).toEqual({ chat: true, seoChecklist });
  });
  it('unticks an item', async () => {
    const { seoChecklist } = await saveSeoTask({ id: 'bing', done: false }, db({ seoChecklist: { bing: 'x', reviews: 'y' } }), fixed);
    expect(seoChecklist).toEqual({ reviews: 'y' });
  });
  it('works when nothing was saved before', async () => {
    const { seoChecklist } = await saveSeoTask({ id: 'mobile', done: true }, db(null), fixed);
    expect(Object.keys(seoChecklist)).toEqual(['mobile']);
  });
  it('404s without company settings', async () => {
    await expect(saveSeoTask({ id: 'mobile', done: true }, { companySettings: { findUnique: async () => null } })).rejects.toMatchObject({ status: 404 });
  });
});
