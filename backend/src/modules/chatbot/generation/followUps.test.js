import { describe, expect, it } from 'vitest';
import { asTravelerQuestion, travelerFollowUps } from './followUps.js';
import { parsePagePath } from './pageContext.js';

describe('traveler follow-ups', () => {
  it('turns assistant prompts into questions the traveler would ask', () => {
    expect(asTravelerQuestion('Tell me the best season')).toBe('What is the best season?');
    expect(asTravelerQuestion('How difficult is it?')).toBe('How difficult is it?');
    expect(asTravelerQuestion('Help me book')).toBe('How can I book?');
    expect(travelerFollowUps(['Book an office visit', 'Best trek for beginners?'])).toEqual([
      'Can I book an office visit?',
      'Best trek for beginners?',
    ]);
  });
});

describe('page context', () => {
  it('reads trek, tour, and country pages without treating a country as a trek', () => {
    expect(parsePagePath('/nepal/everest-region/everest-base-camp').trekSlug).toBe('everest-base-camp');
    expect(parsePagePath('/tours/kathmandu-cultural-tour')).toMatchObject({ kind: 'tour', slug: 'kathmandu-cultural-tour' });
    expect(parsePagePath('/nepal').trekSlug).toBeNull();
    expect(parsePagePath('/tours').kind).toBe('tours');
  });
});
