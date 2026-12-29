import { describe, it, expect } from 'vitest';
import { mapCountryWrite, flattenCountry, normalizeStatus } from './country.mapper.js';

const form = {
  name: 'India',
  slug: 'india',
  code: 'ind',
  status: 'active',
  flag: '🇮🇳',
  description: 'Big',
  capital: 'New Delhi',
  safety: { level: 'safe', concerns: ['x'] },
  content: { overview: 'Hello', attractions: [] },
  translations: { fr: { description: 'Grand' } },
};

describe('country mapper', () => {
  it('maps legacy "active" to PUBLISHED and uppercases the code', () => {
    const data = mapCountryWrite(form, null);
    expect(data.status).toBe('PUBLISHED');
    expect(data.code).toBe('IND');
  });

  it('rejects unknown status and bad slug / code', () => {
    expect(() => normalizeStatus('nope')).toThrow(/Invalid status/);
    expect(() => mapCountryWrite({ ...form, slug: 'Bad Slug' }, null)).toThrow(/slug/i);
    expect(() => mapCountryWrite({ ...form, code: 'INDIA' }, null)).toThrow(/2 or 3 letters/);
  });

  it('stores form-only fields under content.details and reads them back flat', () => {
    const data = mapCountryWrite(form, null);
    expect(data.content.details.capital).toBe('New Delhi');
    const flat = flattenCountry({ id: 'c1', ...data });
    expect(flat.capital).toBe('New Delhi');
    expect(flat.safety.level).toBe('safe');
    expect(flat.flag).toBe('🇮🇳');
    expect(flat._id).toBe('c1');
  });

  it('saves how the photos look, keeps it on other edits and rejects unknown settings', () => {
    const existing = { id: 'c1', name: 'India', slug: 'india', code: 'IND', content: { overview: 'Hello', mediaDisplay: { photos: { layout: 'grid', columns: 4 } } } };
    const data = mapCountryWrite({ mediaDisplay: { photos: { layout: 'masonry' } } }, existing);
    expect(data.content.overview).toBe('Hello');
    expect(flattenCountry({ ...existing, ...data }).mediaDisplay.photos).toMatchObject({ layout: 'masonry', columns: 4 });
    const other = mapCountryWrite({ capital: 'Delhi', content: { mediaDisplay: { photos: { layout: 'spiral' } } } }, existing);
    expect(other.content.mediaDisplay).toEqual(existing.content.mediaDisplay);
    expect(() => mapCountryWrite({ mediaDisplay: { photos: { layout: 'spiral' } } }, existing)).toThrow(/display setting/);
  });

  it('merges partial updates instead of wiping existing JSON', () => {
    const existing = { id: 'c1', name: 'India', slug: 'india', code: 'IND', ...mapCountryWrite(form, null) };
    const patch = mapCountryWrite(
      { content: { overview: 'New' }, safety: { level: 'caution' }, translations: { fr: { name: 'Inde' } } },
      existing
    );
    expect(patch.status).toBe(undefined);
    expect(patch.content.overview).toBe('New');
    expect(patch.content.flag).toBe('🇮🇳');
    expect(patch.content.details.capital).toBe('New Delhi');
    expect(patch.content.details.safety).toEqual({ level: 'caution', concerns: ['x'] });
    expect(patch.translations.fr).toEqual({ description: 'Grand', name: 'Inde' });
  });
});
