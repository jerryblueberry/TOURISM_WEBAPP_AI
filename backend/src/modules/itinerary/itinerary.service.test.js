import { describe, it, expect } from 'vitest';
import { saveItinerary, saveSchema, cleanFrenchDays } from './itinerary.service.js';

/** Tiny in-memory stand-in for the Prisma client, enforcing the (trekId, dayNumber) unique index. */
function fakeDb({ days = [], translations = {} } = {}) {
  const state = { days: days.map((d) => ({ trekId: 't1', ...d })), trek: { id: 't1', translations, itineraryImages: [] }, seq: 100 };
  const assertUnique = () => {
    const nums = state.days.map((d) => d.dayNumber);
    if (new Set(nums).size !== nums.length) throw new Error('Unique constraint failed on (trekId, dayNumber)');
  };
  return {
    state,
    trek: {
      findUnique: async () => state.trek,
      update: async ({ data }) => Object.assign(state.trek, data),
    },
    itineraryDay: {
      findMany: async () => [...state.days].sort((a, b) => a.dayNumber - b.dayNumber),
      deleteMany: async ({ where }) => {
        state.days = state.days.filter((d) => !where.id.in.includes(d.id));
      },
      update: async ({ where, data }) => {
        Object.assign(state.days.find((d) => d.id === where.id), data);
        assertUnique();
      },
      create: async ({ data }) => {
        state.days.push({ id: `new${(state.seq += 1)}`, ...data });
        assertUnique();
      },
    },
  };
}

const row = (id, dayNumber, title) => ({ id, dayNumber, title });

describe('saveItinerary', () => {
  it('reorders, adds and deletes days without tripping the unique day number', async () => {
    const db = fakeDb({ days: [row('a', 1, 'A'), row('b', 2, 'B'), row('c', 3, 'C')] });
    const input = saveSchema.parse({ days: [{ id: 'c', title: 'C' }, { id: 'a', title: 'A edited', altitude: '2840' }, { title: 'New' }] });
    const items = await saveItinerary(db, 't1', input);
    expect(items.map((d) => [d.dayNumber, d.title])).toEqual([[1, 'C'], [2, 'A edited'], [3, 'New']]);
    expect(items[1].altitude).toBe(2840);
    expect(db.state.days.find((d) => d.id === 'b')).toBeUndefined();
  });

  it('stores blank optional values as null', async () => {
    const db = fakeDb({ days: [row('a', 1, 'A')] });
    const input = saveSchema.parse({ days: [{ id: 'a', title: 'A', description: '  ', altitude: '', accommodation: '' }] });
    const [day] = await saveItinerary(db, 't1', input);
    expect(day).toMatchObject({ description: null, altitude: null, accommodation: null });
  });

  it('writes French text per day and keeps other French fields', async () => {
    const db = fakeDb({ days: [row('a', 1, 'A'), row('b', 2, 'B')], translations: { fr: { title: 'Titre' }, es: { title: 'x' } } });
    const input = saveSchema.parse({
      days: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }],
      translations: { fr: { itinerary: [{ title: ' Jour un ', description: '' }, { title: 'Jour deux', meals: 'P, D, S' }] } },
    });
    await saveItinerary(db, 't1', input);
    expect(db.state.trek.translations.fr.title).toBe('Titre');
    expect(db.state.trek.translations.es).toEqual({ title: 'x' });
    expect(db.state.trek.translations.fr.itinerary).toEqual([{ day: 1, title: 'Jour un' }, { day: 2, title: 'Jour deux', meals: 'P, D, S' }]);
  });

  it('does not touch French text or images when they are not sent', async () => {
    const db = fakeDb({ days: [row('a', 1, 'A')], translations: { fr: { itinerary: [{ day: 1, title: 'Un' }] } } });
    await saveItinerary(db, 't1', saveSchema.parse({ days: [{ id: 'a', title: 'A' }] }));
    expect(db.state.trek.translations.fr.itinerary).toEqual([{ day: 1, title: 'Un' }]);
    expect(db.state.trek.itineraryImages).toEqual([]);
  });

  it('refuses days that belong to another trek or were sent twice', async () => {
    const db = fakeDb({ days: [row('a', 1, 'A')] });
    await expect(saveItinerary(db, 't1', saveSchema.parse({ days: [{ id: 'zzz', title: 'X' }] }))).rejects.toMatchObject({ status: 409 });
    await expect(saveItinerary(db, 't1', saveSchema.parse({ days: [{ id: 'a', title: 'X' }, { id: 'a', title: 'Y' }] }))).rejects.toMatchObject({ status: 400 });
  });
});

describe('validation', () => {
  it('needs a title for every day and limits the day count', () => {
    expect(saveSchema.safeParse({ days: [{ title: '  ' }] }).success).toBe(false);
    expect(saveSchema.safeParse({ days: Array.from({ length: 61 }, () => ({ title: 'x' })) }).success).toBe(false);
  });
  it('cleanFrenchDays aligns by position and drops blanks', () => {
    expect(cleanFrenchDays([{ title: 'a' }, null, { description: ' ' }], 2)).toEqual([{ day: 1, title: 'a' }, { day: 2 }]);
  });
});
