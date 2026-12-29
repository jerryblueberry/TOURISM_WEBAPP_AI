import { describe, expect, it } from 'vitest';
import { continuesFlow, currentFlow, isSideQuestion, resumeLabel, splitTurns } from './flow.js';

const user = (content) => ({ role: 'user', content, meta: {} });
const bot = (content, agent) => ({ role: 'assistant', content, meta: agent ? { agent } : {} });
const catalog = [user('Rent trek gear'), bot('We rent…', { intent: 'rental', stage: 'catalog', draft: {} })];

describe('chat forms', () => {
  it('answers real questions asked while a form is open', () => {
    for (const q of ['What is your phone number, WhatsApp and email?', 'Where is your office?', 'What is the best time to trek Everest?', 'How do I get to Kathmandu?', 'Do I need insurance?']) {
      expect(isSideQuestion(q), q).toBe(true);
      expect(continuesFlow(currentFlow(catalog), q), q).toBe(false);
    }
  });

  it('keeps form replies in the form', () => {
    for (const q of ['1 and 3', '2026-12-20 2026-12-30', 'Asha Rai', 'asha@example.com', '+977 9800000000', 'yes', 'Can I try a different email?', 'What sizes do you have?', 'How much is it?', 'Is 3 pm available?', 'Do you have anything tomorrow?']) {
      expect(continuesFlow(currentFlow(catalog), q), q).toBe(true);
    }
  });

  it('picks the form up again after a side question', () => {
    const flow = currentFlow([...catalog, user('Where is your office?'), bot('In Kathmandu.')]);
    expect(flow.paused).toBe(true);
    expect(continuesFlow(flow, '2 and 3')).toBe(true);
    expect(continuesFlow(flow, 'Thanks, that is helpful')).toBe(false);
    expect(resumeLabel(flow)).toBe('Continue my gear rental');
  });

  it('lets go once the form is finished', () => {
    const flow = currentFlow([user('yes'), bot('Request received', { intent: 'rental', stage: 'requested' })]);
    expect(continuesFlow(flow, 'yes')).toBe(false);
    expect(resumeLabel(flow)).toBeNull();
  });

  it('separates personal details given in a form from the ordinary chat', () => {
    const { flow, chat } = splitTurns([user('Best trek?'), bot('Langtang.'), user('asha@example.com'), bot('Thanks', { intent: 'appointment' })]);
    expect(chat.map((m) => m.content)).toEqual(['Best trek?', 'Langtang.']);
    expect(flow.map((m) => m.content)).toEqual(['asha@example.com', 'Thanks']);
  });
});
