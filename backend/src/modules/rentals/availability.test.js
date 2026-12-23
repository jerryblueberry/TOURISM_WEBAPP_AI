import { describe, expect, it } from 'vitest';
import { parseRentalDates, rentalDays, slugify } from './availability.js';

describe('rental helpers', () => {
  it('slugifies titles', () => {
    expect(slugify('Down jacket')).toBe('down-jacket');
  });

  it('counts rental days', () => {
    const pickup = new Date('2026-11-20T03:15:00.000Z');
    const ret = new Date('2026-11-25T12:15:00.000Z');
    expect(rentalDays(pickup, ret)).toBeGreaterThanOrEqual(5);
  });

  it('rejects inverted dates', () => {
    expect(() => parseRentalDates('2026-12-10', '2026-12-09')).toThrow(/after pickup/i);
  });
});
