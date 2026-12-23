import { describe, expect, it } from 'vitest';
import {
  isTranslatable,
  flatten,
  rebuild,
  chunkSegments,
  parseModelJson,
  translateItems,
} from './translate.service.js';

/** Fake model: prefixes every text with "FR:" and returns JSON like the real one. */
const fakeInvoke = async (messages) => {
  const { items } = JSON.parse(messages[1].content);
  return JSON.stringify({ translations: items.map((i) => ({ id: i.id, text: `FR:${i.text}` })) });
};

describe('isTranslatable', () => {
  it('skips urls, emails, numbers, symbols and empty values', () => {
    for (const v of ['', '  ', 'https://example.com/x', 'a@b.co', '8849', '$50', '+977', '🇳🇵', 'x']) {
      expect(isTranslatable(v)).toBe(false);
    }
  });
  it('translates real words', () => {
    expect(isTranslatable('Dal Bhat')).toBe(true);
    expect(isTranslatable('Everest Base Camp trek')).toBe(true);
  });
});

describe('flatten / rebuild', () => {
  const items = {
    name: 'Nepal',
    borders: ['India', 'China'],
    visaTypes: [{ type: 'Tourist', cost: '$50', days: 30 }],
    empty: '',
  };

  it('round-trips structure and non-string values', () => {
    const { segments, skeleton } = flatten(items);
    const map = new Map(segments.map((s) => [s.id, s.text]));
    expect(rebuild(skeleton, map)).toEqual(items);
  });

  it('marks non-translatable segments', () => {
    const { segments } = flatten(items);
    const cost = segments.find((s) => s.text === '$50');
    expect(cost.translatable).toBe(false);
  });
});

describe('chunkSegments', () => {
  it('splits by size and count', () => {
    const segs = Array.from({ length: 10 }, (_, i) => ({ id: i, text: 'x'.repeat(100) }));
    expect(chunkSegments(segs, { chars: 350, segments: 100 }).map((b) => b.length)).toEqual([3, 3, 3, 1]);
    expect(chunkSegments(segs, { chars: 99999, segments: 4 }).map((b) => b.length)).toEqual([4, 4, 2]);
  });
});

describe('parseModelJson', () => {
  it('handles code fences and prose', () => {
    expect(parseModelJson('Here you go:\n```json\n{"translations":[]}\n```')).toEqual({ translations: [] });
  });
  it('throws on garbage', () => {
    expect(() => parseModelJson('no json')).toThrow();
  });
});

describe('translateItems', () => {
  it('translates strings, keeps numbers/urls, preserves shape', async () => {
    const items = {
      name: 'Nepal',
      videoUrl: 'https://youtu.be/abc',
      borders: ['India', 'China'],
      visaTypes: [{ type: 'Tourist', cost: '$50', days: 30 }],
    };
    const { translations, stats } = await translateItems(items, { invoke: fakeInvoke });
    expect(translations).toEqual({
      name: 'FR:Nepal',
      videoUrl: 'https://youtu.be/abc',
      borders: ['FR:India', 'FR:China'],
      visaTypes: [{ type: 'FR:Tourist', cost: '$50', days: 30 }],
    });
    expect(stats).toEqual({ translated: 4, kept: 2, failed: [] });
  });

  it('reports failures without throwing and blanks failed segments', async () => {
    const bad = async () => 'not json';
    const { translations, stats } = await translateItems({ name: 'Nepal', height: '8849' }, { invoke: bad });
    expect(translations.name).toBe('');
    expect(stats.failed).toEqual(['name']);
  });

  it('marks ids the model skipped as failed', async () => {
    const partial = async (messages) => {
      const { items } = JSON.parse(messages[1].content);
      return JSON.stringify({ translations: [{ id: items[0].id, text: 'Un' }] });
    };
    const { translations, stats } = await translateItems({ a: 'One thing', b: 'Another thing' }, { invoke: partial });
    expect(translations).toEqual({ a: 'Un', b: '' });
    expect(stats.failed).toEqual(['b']);
  });
});

import { parseRetryAfter, isRateLimit } from './translate.service.js';

describe('rate limit handling', () => {
  it('reads the wait time Groq asks for', () => {
    expect(parseRetryAfter('Rate limit ... Please try again in 2.6325s. Need more')).toBe(2633);
    expect(parseRetryAfter('try again in 340ms')).toBe(340);
    expect(parseRetryAfter('boom')).toBeNull();
  });

  it('recognises rate limit errors', () => {
    expect(isRateLimit({ status: 429, message: 'x' })).toBe(true);
    expect(isRateLimit(new Error('tokens per minute (TPM) reached'))).toBe(true);
    expect(isRateLimit(new Error('bad json'))).toBe(false);
  });
});
