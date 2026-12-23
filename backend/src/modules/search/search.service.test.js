import { describe, expect, it } from 'vitest';
import { buildIndex, searchIndex } from './search.service.js';

const nepal = { name: 'Nepal', slug: 'nepal' };
const everest = { name: 'Everest Region', slug: 'everest-region' };
const index = buildIndex({
  countries: [{ id: 'c', ...nepal, translations: { fr: { name: 'Népal' } } }],
  regions: [{ id: 'r', ...everest, country: nepal, translations: { fr: { name: "Région de l'Everest" } } }],
  treks: [
    { id: 't1', title: 'Gokyo Lakes Trek', slug: 'gokyo', regionId: 'r', country: nepal, region: everest, durationDays: 12, featured: true },
    { id: 't2', title: 'Everest Classic Trek', slug: 'ebc', regionId: 'r', country: nepal, region: everest, summary: 'Trek to Everest Base Camp' },
  ],
  tours: [{ id: 'o', title: 'Kathmandu Cultural Tour', slug: 'ktm', heroImage: { url: '/k.jpg' }, content: { durationDays: 1 }, country: nepal }],
});
const ids = (q, lang) => searchIndex(index, { q, lang }).map((i) => i.id);

describe('site search', () => {
  it('puts name matches before place matches', () => {
    expect(ids('everest')).toEqual(['t2', 'r', 't1']);
  });
  it('matches words in any order, and in the summary', () => {
    expect(ids('trek gokyo')).toEqual(['t1']);
    expect(ids('base camp')).toEqual(['t2']);
  });
  it('ignores accents and answers in French', () => {
    expect(searchIndex(index, { q: 'nepal', lang: 'fr' })[0]).toMatchObject({ id: 'c', title: 'Népal', href: '/nepal' });
    expect(ids('région', 'fr')).toContain('r');
  });
  it('suggests featured treks before anything is typed', () => {
    expect(ids('')).toEqual(['t1']);
  });
  it('returns nothing for no match, and only the fields the dropdown needs', () => {
    expect(ids('zzz')).toEqual([]);
    expect(searchIndex(index, { q: 'kathmandu' })[0]).toEqual({
      id: 'o', type: 'tour', href: '/tours/ktm', image: '/k.jpg', days: 1, title: 'Kathmandu Cultural Tour', place: 'Nepal',
    });
  });
});
