import { describe, expect, it } from 'vitest';
import {
  buildSmalltalkReply,
  looksLikeBye,
  looksLikeGreeting,
  looksLikeSmalltalk,
  looksLikeThanks,
} from './smalltalk.js';

describe('smalltalk', () => {
  it('detects greetings', () => {
    expect(looksLikeGreeting('hi')).toBe(true);
    expect(looksLikeGreeting('Hello!')).toBe(true);
    expect(looksLikeGreeting('namaste')).toBe(true);
    expect(looksLikeGreeting('good morning')).toBe(true);
    expect(looksLikeGreeting('How hard is Everest?')).toBe(false);
  });

  it('detects thanks and bye', () => {
    expect(looksLikeThanks('thank you')).toBe(true);
    expect(looksLikeBye('bye')).toBe(true);
    expect(looksLikeSmalltalk('hi')).toBe(true);
  });

  it('returns a warm welcome for hi', () => {
    const r = buildSmalltalkReply('hi');
    expect(r.answer).toMatch(/welcome|Namaste/i);
    expect(r.answer).not.toMatch(/collect a few details/i);
    expect(r.agent.intent).toBe('smalltalk');
  });
});
