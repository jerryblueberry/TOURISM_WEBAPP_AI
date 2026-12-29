import { describe, expect, it, vi } from 'vitest';
import { invokeWithFallback, waitFromError } from './llm.js';
import { loadChatbotConfig } from './config.js';
import { itinerarySections, searchQuery } from './retrieval/retriever.js';

const busy = (msg = 'rate_limit') => Object.assign(new Error(msg), { status: 429 });
const setup = (...results) => {
  const used = [];
  const run = vi.fn(async (model) => {
    used.push(model);
    const r = results.shift();
    if (r instanceof Error) throw r;
    return r;
  });
  const wait = vi.fn(async () => {});
  return { used, wait, go: () => invokeWithFallback(run, { wait, getModel: ({ fallback }) => (fallback ? 'backup' : 'main') }) };
};

describe('invokeWithFallback', () => {
  it('moves to the backup model at once when the main one is busy', async () => {
    const t = setup(busy(), 'ok');
    expect(await t.go()).toBe('ok');
    expect(t.used).toEqual(['main', 'backup']);
    expect(t.wait).not.toHaveBeenCalled();
  });
  it('waits once when both are busy for a short time, then uses the one that is free first', async () => {
    const t = setup(busy('Please try again in 4.2s'), busy('Please try again in 900ms'), 'ok');
    expect(await t.go()).toBe('ok');
    expect(t.wait).toHaveBeenCalledWith(1150);
    expect(t.used).toEqual(['main', 'backup', 'backup']);
  });
  it('gives up quickly when the daily limit is reached, and does not retry other errors', async () => {
    const daily = setup(busy('Please try again in 14m2.5s'), busy('Please try again in 12m0s'));
    await expect(daily.go()).rejects.toThrow(/12m/);
    expect(daily.wait).not.toHaveBeenCalled();
    const bad = setup(Object.assign(new Error('bad key'), { status: 401 }));
    await expect(bad.go()).rejects.toThrow('bad key');
    expect(waitFromError(new Error('x'))).toBeNull();
  });
  it('never uses the main model as its own backup', () => {
    const m = 'openai/gpt-oss-20b';
    expect(loadChatbotConfig({ GROQ_MODEL: m, GROQ_FALLBACK_MODEL: m }).groqFallbackModel).toBe('openai/gpt-oss-120b');
    expect(loadChatbotConfig({ GROQ_MODEL: m, GROQ_FALLBACK_MODEL: 'other' }).groqFallbackModel).toBe('other');
  });
});

describe('itinerarySections', () => {
  it('recognises itinerary questions and the days asked about', () => {
    expect(itinerarySections('What does the itinerary look like for the first three days?')).toEqual(['Itinerary overview', 'Itinerary']);
    expect(itinerarySections('Where do we sleep on day 3?')).toContain('Itinerary Day 3');
    expect(itinerarySections('How many days is this trek?')).toEqual([]);
  });
});

describe('searchQuery', () => {
  const history = [{ role: 'user', content: 'Tell me about Everest Classic' }, { role: 'assistant', content: 'It is…' }];
  it('adds the previous question to a follow-up only', () => {
    expect(searchQuery('How long is it?', history)).toBe('Tell me about Everest Classic How long is it?');
    expect(searchQuery('Which permits do I need for Manaslu?', history)).toBe('Which permits do I need for Manaslu?');
    expect(searchQuery('Where is your office?', history)).toBe('Where is your office?');
    expect(searchQuery('How hard is this trek?', history, { slug: 'langtang' })).toBe('How hard is this trek?');
    expect(searchQuery('How long is it?')).toBe('How long is it?');
  });
});
