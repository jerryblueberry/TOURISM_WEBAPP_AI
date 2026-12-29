import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../lib/prisma.js', () => ({ prisma: {} }));

const { completeItinerary, dropUnsupported, unsupportedFacts } = await import('./verify.js');
const { dayRanges, departuresChunk, factsToChunk, loadFacts, monthsAsked } = await import('../retrieval/liveFacts.js');

const day = (n, title, altitude) => ({ day: n, title, altitude, description: `Walk ${n}` });
const langtang = {
  kind: 'trek', slug: 'langtang-valley-trek', title: 'Langtang Valley Trek', href: '/nepal/langtang/langtang-valley-trek', durationDays: 10, maxAltitudeM: 4984,
  difficulty: 'MODERATE', bestMonths: ['March', 'October'], departures: [], covers: {},
  days: [day(1, 'Arrive in Kathmandu', 1400), day(2, 'Drive to Syabrubesi', 1550), day(3, 'Trek to Lama Hotel', 2470), day(4, 'Trek to Langtang', 3430)],
};
const full = { ...langtang, durationDays: 4 };

describe('itinerary answers', () => {
  it('keeps a complete answer as written', () => {
    const answer = 'Here is the plan:\n- Day 1: Kathmandu\n- Day 2: Syabrubesi\n- Day 3: Lama Hotel\n- Day 4: Langtang';
    expect(completeItinerary(answer, [full], null)).toEqual({ answer, complete: true });
  });

  it('uses the itinerary from the website when a day is left out or made up', () => {
    for (const answer of ['The plan: Day 1: Kathmandu, Day 2: Syabrubesi.', 'The plan: Day 1: a, Day 2: b, Day 3: c, Day 4: d, Day 5: Kyanjin Gompa.']) {
      const out = completeItinerary(answer, [full], null).answer;
      expect(out).toContain('**Day 4** – Trek to Langtang (3430 m)');
      expect(out).not.toContain('Kyanjin');
    }
  });

  it('says which days are not on the website, once', () => {
    const { answer, complete } = completeItinerary('- Day 1: a\n- Day 2: b\n- Day 3: c\n- Day 4: d\n\nOur team can share the full schedule with you.', [langtang], null);
    expect(complete).toBe(false);
    expect(answer).toMatch(/Days 5 to 10 are not on our website yet\. Our team can share the full schedule with you\.$/);
    expect(answer.match(/full schedule/g)).toHaveLength(1);
  });

  it('answers for the days that were asked about', () => {
    expect(completeItinerary('On day 3 you walk to Lama Hotel.', [langtang], [3])).toEqual({ answer: 'On day 3 you walk to Lama Hotel.', complete: true });
    expect(completeItinerary('On day 7 you reach Kyanjin.', [langtang], [7]).answer).toMatch(/^Day 7 of the Langtang Valley Trek is not on our website yet/);
    expect(completeItinerary('It is lovely.', [{ ...langtang, days: [] }], null).answer).toMatch(/not on our website yet\. The whole trip takes 10 days/);
  });

  it('leaves replies in other languages alone', () => {
    const french = "Voici l'itinéraire : jour 1, Katmandou.";
    expect(completeItinerary(french, [langtang], null).answer).toBe(french);
  });
});

describe('facts in other answers', () => {
  const basis = 'Max altitude: 4984 m\nDuration: 10 days\nDeparture 5 March 2027: 8 seats left. Fly in on 2027-03-04.';
  it('accepts facts we have, however they are written', () => {
    expect(unsupportedFacts('It climbs to 4,984 m in 10 days. We leave on March 5, 2027, or meet on 4 March.', basis)).toEqual([]);
    expect(unsupportedFacts('A 10‑day trek up to 4 984 metres.', basis)).toEqual([]);
  });
  it('finds and removes the ones we do not have', () => {
    expect(unsupportedFacts('It climbs to 5,364 m in 14 days from 9 April.', basis)).toEqual(['5364', '9 apr', '14']);
    expect(dropUnsupported('It is a lovely trek. It reaches 5,364 m. It takes 10 days.', basis)).toEqual({ answer: 'It is a lovely trek. It takes 10 days.', dropped: true });
    expect(dropUnsupported('- High point: 5,364 m\n- Length: 10 days', basis).answer).toBe('- Length: 10 days');
  });
});

describe('live details', () => {
  it('writes day ranges in plain words', () => {
    expect(dayRanges([5, 6, 7, 9])).toBe('5 to 7 and 9');
    expect(dayRanges([2, 3])).toBe('2 and 3');
  });
  it('lists the itinerary only when asked, with the missing days', () => {
    expect(factsToChunk(langtang, { topic: 'itinerary' }).content).toMatch(/Day 3: Trek to Lama Hotel \(2470 m\)[\s\S]*Not described on our website: day 5 to 10\./);
    expect(factsToChunk(langtang, { topic: 'difficulty' }).content).not.toContain('Day 3');
  });
  it('shows departures in the month asked about, or the next ones', async () => {
    const at = (iso) => ({ startDate: new Date(iso), seatsLeft: 8, trek: { title: 'Everest Classic Trek' } });
    const db = { departure: { findMany: async () => [at('2027-01-06'), at('2027-03-09')] } };
    expect((await departuresChunk({ db, text: 'which trips leave in march' })).content).toBe('Upcoming departures (current)\nEverest Classic Trek. Departure 9 March 2027: 8 seats left');
    expect((await departuresChunk({ db, text: 'any trips in june' })).content).toMatch(/No fixed departures are listed in June\. The next ones are:\n.*6 January 2027/);
    expect(monthsAsked('may i join in october')).toEqual([10]);
  });
  it('asks the database for upcoming, open departures only', async () => {
    const db = { trek: { findMany: vi.fn(async () => []) }, tour: { findMany: vi.fn(async () => []) } };
    const now = new Date('2026-12-29');
    await loadFacts([{ kind: 'trek', slug: 'a' }], { db, now });
    expect(db.trek.findMany.mock.calls[0][0].include.departures.where).toEqual({ status: { in: ['OPEN', 'LIMITED'] }, startDate: { gte: now } });
    expect(db.tour.findMany).not.toHaveBeenCalled();
  });
});
