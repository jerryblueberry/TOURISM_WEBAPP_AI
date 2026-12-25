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
});
