import { describe, expect, it } from 'vitest';
import { extractDates, looksLikeRental, mergeRentalDraftFromHistory } from './rentalFlow.js';

describe('rentalFlow helpers', () => {
  it('detects rental intent', () => {
    expect(looksLikeRental('I want to rent a sleeping bag')).toBe(true);
    expect(looksLikeRental('How hard is Everest?')).toBe(false);
  });

  it('extracts two dates', () => {
    const d = extractDates('pickup 2026-12-20 return 2026-12-28');
    expect(d.pickupDate).toBe('2026-12-20');
    expect(d.returnDate).toBe('2026-12-28');
  });

  it('keeps confirm stage from assistant meta for HITL yes', () => {
    const draft = mergeRentalDraftFromHistory([
      {
        role: 'assistant',
        content: 'Please confirm',
        meta: {
          agent: {
            intent: 'rental',
            stage: 'confirm',
            draft: { name: 'Chat Tester', email: 'chat.tester@example.com' },
          },
        },
      },
    ]);
    expect(draft.stage).toBe('confirm');
    expect(draft.name).toBe('Chat Tester');
  });
});
