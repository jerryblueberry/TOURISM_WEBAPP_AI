import { describe, expect, it } from 'vitest';
import {
  extractContact,
  extractManageAction,
  extractSlotIso,
  looksLikeAppointment,
  looksLikeManageAppointment,
  pickCandidateIndex,
} from './appointmentFlow.js';

describe('appointmentFlow helpers', () => {
  it('detects booking intent', () => {
    expect(looksLikeAppointment('I want to book an office visit')).toBe(true);
    expect(looksLikeAppointment('How hard is Everest?')).toBe(false);
  });

  it('detects cancel / reschedule intent', () => {
    expect(looksLikeManageAppointment('Please cancel my appointment')).toBe(true);
    expect(looksLikeManageAppointment('I need to reschedule my visit')).toBe(true);
    expect(looksLikeManageAppointment('book an office visit')).toBe(false);
    expect(looksLikeAppointment('cancel my booking')).toBe(true);
  });

  it('extracts manage action', () => {
    expect(extractManageAction('cancel my appointment')).toBe('cancel');
    expect(extractManageAction('reschedule please')).toBe('reschedule');
    expect(extractManageAction('hello')).toBe(null);
  });

  it('extracts contact fields', () => {
    const c = extractContact('My name is Sajan Koirala, email sajan@test.com phone +977 9851000111');
    expect(c.name).toMatch(/Sajan/i);
    expect(c.email).toBe('sajan@test.com');
    expect(c.phone).toContain('977');
  });

  it('picks slot by option number, 12h time, or date + time', () => {
    const slots = [
      { startsAt: 'a', label: '2026-11-20 10:00', dateStr: '2026-11-20', time24: '10:00' },
      { startsAt: 'b', label: '2026-11-20 10:30', dateStr: '2026-11-20', time24: '10:30' },
      { startsAt: 'c', label: '2026-11-20 15:00', dateStr: '2026-11-20', time24: '15:00' },
      { startsAt: 'd', label: '2026-11-21 10:00', dateStr: '2026-11-21', time24: '10:00' },
      { startsAt: 'e', label: '2026-11-21 15:30', dateStr: '2026-11-21', time24: '15:30' },
      { startsAt: 'f', label: '2026-11-22 11:00', dateStr: '2026-11-22', time24: '11:00' },
    ];
    expect(extractSlotIso('option 2', slots)).toBe('b');
    expect(extractSlotIso('6', slots)).toBe('f');
    expect(extractSlotIso('3:00 pm', slots)).toBe('c');
    expect(extractSlotIso('Nov 21 3:30pm', slots)).toBe('e');
    expect(extractSlotIso('2026-11-21 10:00', slots)).toBe('d');
    expect(extractSlotIso('6:00 pm', slots)).toBe(null);
  });

  it('rejects non-Nepali phone numbers and does not confuse dates with phones', () => {
    expect(extractContact('9851134724').phone).toBe('9851134724');
    expect(extractContact('09851134724').phone).toBe('9851134724');
    expect(extractContact('+1 415 555 1234').phone).toBe(null);
    expect(extractContact('2026-12-16 15:00').phone).toBe(null);
  });

  it('picks appointment candidate by number', () => {
    const candidates = [
      { id: 'x', label: '2026-11-21 10:00' },
      { id: 'y', label: '2026-11-24 14:00' },
    ];
    expect(pickCandidateIndex('2', candidates)).toBe(1);
    expect(pickCandidateIndex('first', candidates)).toBe(0);
  });
});
