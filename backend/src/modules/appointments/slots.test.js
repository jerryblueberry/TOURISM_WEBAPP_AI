import { describe, expect, it } from 'vitest';
import {
  buildSlotsForDay,
  formatKtmSlotParts,
  isValidEmail,
  isValidNepalPhone,
  isValidPhone,
  normalizePhone,
  parseHm,
} from './slots.js';

describe('appointment slots helpers', () => {
  it('parses HH:mm', () => {
    expect(parseHm('10:00')).toEqual({ h: 10, m: 0 });
    expect(parseHm('17:30')).toEqual({ h: 17, m: 30 });
  });

  it('builds 30-min slots for a weekday rule', () => {
    const rule = {
      weekday: 1, // Monday
      startTime: '10:00',
      endTime: '12:00',
      slotMinutes: 30,
      capacity: 1,
      timezone: 'Asia/Kathmandu',
      active: true,
    };
    // 2026-11-23 is a Monday
    const slots = buildSlotsForDay('2026-11-23', [rule], new Set());
    expect(slots.map((s) => s.label)).toEqual([
      '2026-11-23 10:00',
      '2026-11-23 10:30',
      '2026-11-23 11:00',
      '2026-11-23 11:30',
    ]);
    expect(slots[0].capacity).toBe(1);
  });

  it('excludes starts that are already taken', () => {
    const rule = {
      weekday: 1,
      startTime: '10:00',
      endTime: '11:00',
      slotMinutes: 30,
      capacity: 1,
      timezone: 'Asia/Kathmandu',
      active: true,
    };
    const taken = new Set(['2026-11-23T04:15:00.000Z']); // 10:00 NPT = UTC+5:45
    const slots = buildSlotsForDay('2026-11-23', [rule], taken);
    expect(slots.map((s) => s.label)).toEqual(['2026-11-23 10:30']);
  });

  it('validates contact fields with Nepali phone rules', () => {
    expect(isValidEmail('a@b.co')).toBe(true);
    expect(isValidEmail('sajan2121089@iimscollege.edu.np')).toBe(true);
    expect(isValidEmail('nope')).toBe(false);
    expect(isValidEmail('bad@domain')).toBe(false);
    expect(isValidEmail('a..b@domain.com')).toBe(false);

    // Valid Nepali mobile & landline formats
    expect(isValidPhone('+9779851134724')).toBe(true);
    expect(isValidPhone('9851134724')).toBe(true);
    expect(isValidNepalPhone('9851134724')).toBe(true);
    expect(isValidNepalPhone('09851134724')).toBe(true);
    expect(isValidNepalPhone('9741234567')).toBe(true);
    expect(isValidNepalPhone('9612345678')).toBe(true);
    expect(isValidNepalPhone('00977 9851134724')).toBe(true);
    expect(isValidNepalPhone('9779851134724')).toBe(true);
    expect(isValidNepalPhone('01-4123456')).toBe(true);
    expect(isValidNepalPhone('+977 1 4123456')).toBe(true);

    // Invalid / non-Nepali numbers
    expect(isValidPhone('12')).toBe(false);
    expect(isValidNepalPhone('9912345678')).toBe(false);
    expect(isValidNepalPhone('985113472')).toBe(false);
    expect(isValidNepalPhone('+14155551234')).toBe(false);
    expect(isValidNepalPhone('12345678')).toBe(false);

    expect(normalizePhone('+977-985-113-4724')).toBe('+9779851134724');
    expect(normalizePhone('09851134724')).toBe('9851134724');
    expect(normalizePhone('00977 985-113-4724')).toBe('+9779851134724');
    expect(normalizePhone('9779851134724')).toBe('+9779851134724');
  });

  it('formats Kathmandu slot parts cleanly', () => {
    const parts = formatKtmSlotParts('2026-12-16T09:15:00.000Z');
    expect(parts.label).toBe('2026-12-16 15:00');
    expect(parts.dateStr).toBe('2026-12-16');
    expect(parts.time24).toBe('15:00');
    expect(parts.time12).toBe('3:00 PM');
    expect(parts.dateLabel).toBe('Wed, Dec 16');
  });
});
