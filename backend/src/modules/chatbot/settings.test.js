import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_CONTACT, validateChatbotSettings } from '@tourism/shared';
import { resolveSettings, saveChatbotSettings } from './settings.js';
import { publicCompany } from '../../lib/json.js';
import { trekFacts } from './ingest/loaders.js';

describe('chatbot settings', () => {
  it('gives the website details until the team saves its own', () => {
    expect(resolveSettings({ branding: { theme: {} }, features: {} })).toEqual({ contact: DEFAULT_CONTACT, notes: '' });
    expect(resolveSettings(null).contact.email).toBe(DEFAULT_CONTACT.email);
  });
  it('uses saved details, and keeps a field the team emptied empty', () => {
    const { contact } = resolveSettings({ branding: { contactPhone: '1' }, features: { chatbot: { contact: { phone: '+977 9800000000', officePhone: '' } } } });
    expect(contact).toMatchObject({ phone: '+977 9800000000', officePhone: '', email: DEFAULT_CONTACT.email });
  });
  it('explains mistakes in plain English', () => {
    expect(validateChatbotSettings({ contact: { phone: 'call me', email: 'nope' }, notes: 'x'.repeat(2001) }).errors).toMatchObject({
      phone: expect.stringMatching(/phone number/),
      email: expect.stringMatching(/email/),
      notes: expect.stringMatching(/2000/),
    });
    expect(validateChatbotSettings({}).errors.phone).toMatch(/at least/);
  });
  it('saves without touching other settings, and stays out of public company data', async () => {
    const db = { companySettings: { findUnique: vi.fn(async () => ({ features: { blog: true, chatbotSync: { trek: 'x' } } })), update: vi.fn(async () => ({})) } };
    await saveChatbotSettings({ contact: DEFAULT_CONTACT, notes: ' Closed in Dashain. ' }, db);
    const { features } = db.companySettings.update.mock.calls[0][0].data;
    expect(features).toMatchObject({ blog: true, chatbotSync: { trek: 'x' }, chatbot: { notes: 'Closed in Dashain.' } });
    expect(publicCompany({ id: 'company', features }).features).toEqual({ blog: true });
  });
});

describe('trekFacts', () => {
  it('reads filled-in fields as facts and leaves out empty ones', () => {
    const facts = trekFacts({
      extra: { insurance: { required: false, minimumCoverage: '' }, meals: { included: ['Breakfast', 'Dinner'] }, booking: { customizable: true }, order: '', heroImage: '/uploads/a.jpg' },
      faq: [{ question: 'How fit?', answer: 'Walk 5 hours.' }],
    });
    expect(facts).toEqual(['Meals included: Breakfast, Dinner', 'Booking customizable: yes', 'Q: How fit?\nA: Walk 5 hours.']);
  });
});
