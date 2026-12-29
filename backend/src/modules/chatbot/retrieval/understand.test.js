import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../lib/prisma.js', () => ({ prisma: {} }));

const { toPlace } = await import('./places.js');
const { clarifyAnswer, correctSpelling, daysAsked, understand } = await import('./understand.js');
const { parsePagePath } = await import('../generation/pageContext.js');
const { PLACES, QUESTIONS } = await import('./questions.fixture.js');

const places = PLACES.map(toPlace);
const ask = (question, path = '/', history = []) => {
  const page = parsePagePath(path);
  return understand({ question, page, trekSlug: page.trekSlug, history, places, byMeaning: async () => null });
};

describe('understanding questions', () => {
  it.each(QUESTIONS)('%s (on %s)', async (question, path, topic, slugs, asks = false) => {
    const out = await ask(question, path);
    expect(out.topic).toBe(topic);
    expect(out.places.map((p) => p.slug).sort()).toEqual([...slugs].sort());
    expect(Boolean(out.clarify)).toBe(asks);
  });

  it('corrects travel words and leaves everything else as typed', () => {
    expect(correctSpelling('Anapurna itenray in winter', places)).toBe('annapurna itinerary in winter');
    expect(correctSpelling('for instance the attitude of the reason', places)).toBe('for instance the attitude of the reason');
  });

  it('offers only the treks a name could mean, and treks of the region being viewed', async () => {
    expect((await ask('annapurna itinerary')).clarify.options).toEqual(['Annapurna Base Camp Trek', 'Annapurna Circuit Trek']);
    const region = await ask('What is the itinerary?', '/nepal/everest-region');
    expect(region.clarify.options[0]).toBe('Everest Classic Trek');
    expect(region.clarify.options).not.toContain('Langtang Valley Trek');
    expect(clarifyAnswer(region.clarify)).toMatch(/^Which trek do you mean\?/);
  });

  it('joins the reply to the question we asked about', async () => {
    const history = [
      { role: 'user', content: 'What happens each day?' },
      { role: 'assistant', content: 'Which trek?', meta: { clarify: { topic: 'itinerary', question: 'What happens each day?' } } },
    ];
    const out = await ask('langtng', '/', history);
    expect(out).toMatchObject({ topic: 'itinerary', question: 'What happens each day? (Langtang Valley Trek)', clarify: null });
    expect(out.places[0].slug).toBe('langtang-valley-trek');
  });

  it('remembers the trek from earlier in the chat', async () => {
    const history = [{ role: 'user', content: 'Tell me about Everest Classic' }, { role: 'assistant', content: 'It is…' }];
    expect((await ask('How many days is it?', '/', history)).places[0].slug).toBe('everest-classic-trek');
    expect((await ask('Which trek is easiest?', '/', history)).places).toEqual([]);
  });

  it('knows which days were asked for', () => {
    expect(daysAsked('where do we sleep on day 3')).toEqual([3]);
    expect(daysAsked('the first three days')).toEqual([1, 2, 3]);
    expect(daysAsked('days 2 to 4')).toEqual([2, 3, 4]);
    expect(daysAsked('what is the itinerary')).toBeNull();
  });
});
