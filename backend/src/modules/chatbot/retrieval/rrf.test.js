import { describe, it, expect } from 'vitest';
import { reciprocalRankFusion, mmr } from './rrf.js';

describe('rrf', () => {
  it('fuses ranks', () => {
    const a = [{ id: '1', content: 'x' }, { id: '2', content: 'y' }];
    const b = [{ id: '2', content: 'y' }, { id: '3', content: 'z' }];
    const fused = reciprocalRankFusion([a, b], { limit: 3 });
    expect(fused[0].id).toBe('2');
  });
});

describe('mmr', () => {
  it('selects diverse items', () => {
    const items = [
      { id: '1', score: 1, content: 'everest base camp altitude' },
      { id: '2', score: 0.9, content: 'everest base camp altitude height' },
      { id: '3', score: 0.8, content: 'annapurna circuit spring season' },
    ];
    const out = mmr(items, { limit: 2 });
    expect(out).toHaveLength(2);
    expect(out[0].id).toBe('1');
  });
});
