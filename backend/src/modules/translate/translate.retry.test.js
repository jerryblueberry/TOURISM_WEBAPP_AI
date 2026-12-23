import { describe, it, expect, vi, beforeEach } from 'vitest';

const calls = [];
let script = [];

vi.mock('../chatbot/llm.js', () => ({
  getChatModel: (opts) => ({
    invoke: async () => {
      calls.push(opts);
      const step = script.shift();
      if (step instanceof Error) throw step;
      return { content: step };
    },
  }),
}));

const { invokeTranslationModel } = await import('./translate.service.js');

const rateLimit = (secs) =>
  Object.assign(new Error(`Rate limit reached. Please try again in ${secs}s.`), { status: 429 });

describe('invokeTranslationModel', () => {
  beforeEach(() => {
    calls.length = 0;
    script = [];
  });

  it('waits the time Groq asks for, then succeeds, using low reasoning effort', async () => {
    script = [rateLimit(2), '{"ok":true}'];
    const waits = [];
    const out = await invokeTranslationModel([], { wait: async (ms) => waits.push(ms) });
    expect(out).toBe('{"ok":true}');
    expect(waits).toEqual([2500]);
    expect(calls.every((c) => c.reasoningEffort === 'low')).toBe(true);
  });

  it('switches to the fallback model after repeated limits', async () => {
    script = [rateLimit(1), rateLimit(1), '{"ok":1}'];
    await invokeTranslationModel([], { wait: async () => {} });
    expect(calls.map((c) => c.fallback)).toEqual([false, false, true]);
  });

  it('gives up with rateLimited=true after the attempts are exhausted', async () => {
    script = [rateLimit(1), rateLimit(1), rateLimit(1), rateLimit(1)];
    await expect(invokeTranslationModel([], { wait: async () => {} })).rejects.toMatchObject({ rateLimited: true });
  });

  it('does not retry non rate-limit errors', async () => {
    script = [Object.assign(new Error('bad request'), { status: 400 })];
    await expect(invokeTranslationModel([], { wait: async () => {} })).rejects.toThrow('bad request');
    expect(calls).toHaveLength(1);
  });
});
