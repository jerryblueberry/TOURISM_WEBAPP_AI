import { prisma } from '../../../lib/prisma.js';

/** The treks and tours on the website, and how to recognise them in a traveller's words. */
const TTL_MS = 5 * 60 * 1000;
let cached = null;

// Words many names share. "base camp" alone does not say which trek; "annapurna" does.
const SHARED_WORDS = new Set(
  'base camp circuit classic upper lower valley trek trekking tour tours region highlights highlight cultural culture wildlife safari lakeside climbing climb peak hill expedition pass via the and of in'.split(' ')
);
const NICKNAMES = [
  [/\bebc\b/g, 'everest base camp'],
  [/\babc\b/g, 'annapurna base camp'],
];

/** Lower case, no accents or punctuation, nicknames written out. */
export function normalise(text) {
  let t = String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, (mark) => (/[\u0300-\u036f]/.test(mark) ? '' : mark))
    .replace(/[^\p{L}\p{M}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  for (const [pattern, full] of NICKNAMES) t = t.replace(pattern, full);
  return t;
}

const wordsOf = (text) => normalise(text).split(/[\s-]+/).filter(Boolean);

export function toPlace(row) {
  const words = [...new Set(wordsOf(row.title))];
  return {
    ...row,
    names: words.filter((w) => w.length >= 3 && !SHARED_WORDS.has(w) && !/^\d+$/.test(w)),
    shared: words.filter((w) => SHARED_WORDS.has(w) && w.length >= 4 && !/^(trek|trekking|tours?|region)$/.test(w)),
  };
}

export async function getPlaces({ db = prisma } = {}) {
  if (cached && Date.now() < cached.expires) return cached.value;
  const [treks, tours] = await Promise.all([
    db.trek.findMany({
      where: { visible: true, deletedAt: null },
      select: { slug: true, title: true, region: { select: { slug: true } }, _count: { select: { itineraryDays: true } } },
      orderBy: { title: 'asc' },
    }),
    db.tour.findMany({ where: { visible: true }, select: { slug: true, title: true, content: true, region: { select: { slug: true } } }, orderBy: { title: 'asc' } }),
  ]);
  const value = [
    ...treks.map((t) => toPlace({ kind: 'trek', slug: t.slug, title: t.title, region: t.region?.slug || null, days: t._count.itineraryDays })),
    ...tours.map((t) => toPlace({ kind: 'tour', slug: t.slug, title: t.title, region: t.region?.slug || null, days: Array.isArray(t.content?.itinerary) ? t.content.itinerary.length : 0 })),
  ];
  cached = { value, expires: Date.now() + TTL_MS };
  return value;
}

export function clearPlaces() {
  cached = null;
}

/**
 * Which treks or tours a text names.
 * `ambiguous` means one name fits several ("Annapurna" is both the base camp and the circuit).
 */
export function matchPlaces(text, places) {
  const words = new Set(wordsOf(text));
  const byName = new Map();
  for (const place of places) {
    const named = place.names.filter((w) => words.has(w));
    if (!named.length) continue;
    const score = named.length + 0.5 * place.shared.filter((w) => words.has(w)).length;
    const key = named.join(' ');
    const best = byName.get(key);
    if (!best || score > best.score) byName.set(key, { score, places: [place] });
    else if (score === best.score) best.places.push(place);
  }
  let groups = [...byName.values()];
  // "From Kathmandu to Langtang" is about the trek; Kathmandu is only where it starts.
  if (!words.has('tour') && !words.has('tours') && groups.some((g) => g.places.some((p) => p.kind === 'trek'))) {
    groups = groups.map((g) => ({ ...g, places: g.places.filter((p) => p.kind === 'trek') })).filter((g) => g.places.length);
  }
  return { places: [...new Set(groups.flatMap((g) => g.places))], ambiguous: groups.length === 1 && groups[0].places.length > 1 };
}
