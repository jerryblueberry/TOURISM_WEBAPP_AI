import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../lib/prisma.js', () => ({
  prisma: {
    companySettings: {
      findUnique: async () => ({
        branding: {
          contactPhone: '+977 9851134724',
          whatsapp: '+977 9851087925',
          contactEmail: 'yatrahimalaya2008@gmail.com',
          contactAddress: 'Tarkeshwar-11, Kathmandu',
        },
      }),
    },
  },
}));

const { enforceKnownContacts } = await import('./contact.js');

describe('contact guard', () => {
  it('replaces invented phones and emails with the company details', async () => {
    const text = await enforceKnownContacts('Phone: +977 1 1234567\nEmail: info@yatrahimalaya.com\nDuration: 15 days');
    expect(text).toContain('+977 9851134724');
    expect(text).toContain('yatrahimalaya2008@gmail.com');
    expect(text).toContain('15 days');
    expect(text).not.toContain('1234567');
    expect(text).not.toContain('info@yatrahimalaya.com');
  });

  it('leaves dates, altitudes and price ranges as written', async () => {
    const text = 'Departs 2026-10-01 - 2026-10-15, from 12000 - 15000 NPR, up to 3440 - 5545 m';
    expect(await enforceKnownContacts(text)).toBe(text);
  });
  it('keeps our numbers however they are written, and numbers found in the notes', async () => {
    const text = 'Call +977\u2011985\u20111134724 or the embassy on +977 1 4412345 (visa@embassy.np)';
    expect(await enforceKnownContacts(text, 'Embassy: +977-1-4412345, visa@embassy.np')).toBe(text);
  });
});
