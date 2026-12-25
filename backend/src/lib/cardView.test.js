import { describe, expect, it } from 'vitest';
import { toCard } from './cardView.js';

describe('toCard', () => {
  it('keeps what a card shows and drops the rest', () => {
    const card = toCard({ id: '1', title: 'EBC', featured: false, priceFrom: 0, content: { faq: [1] }, itinerary: [{}], meta: {}, subtitle: null });
    expect(card).toEqual({ id: '1', title: 'EBC', featured: false, priceFrom: 0 });
    expect(toCard({ id: '2', type: 'cultural', category: 'trekking', itinerary: [{}] })).toEqual({
      id: '2',
      type: 'cultural',
      category: 'trekking',
    });
  });

  it('keeps only the card text of each language', () => {
    const card = toCard({ id: '1', translations: { fr: { title: 'Camp de base', content: { overview: 'long' } }, de: null } });
    expect(card.translations).toEqual({ fr: { title: 'Camp de base' } });
  });

  it('copes with missing or malformed translations', () => {
    expect(toCard({ id: '1', translations: [] })).toEqual({ id: '1' });
    expect(toCard({ id: '1' })).toEqual({ id: '1' });
  });
});
