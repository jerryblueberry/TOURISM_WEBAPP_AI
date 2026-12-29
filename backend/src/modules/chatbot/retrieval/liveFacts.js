import { env } from '../../../config/env.js';
import { prisma } from '../../../lib/prisma.js';
import { trekFacts } from '../ingest/loaders.js';

/**
 * Facts read from the database at the moment a traveller asks: days, altitude, seats and departure dates.
 * The search index is a copy that can be a little behind; these are always current.
 */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const clip = (text, max) => {
  const t = String(text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max).replace(/\s+\S*$/, '')}…` : t;
};

export const dayLine = (d) => `Day ${d.day}: ${d.title}${d.altitude != null && !/\d\s*m\b/.test(d.title) ? ` (${d.altitude} m)` : ''}`;

/** [5, 6, 7, 9] -> "5 to 7 and 9" */
export function dayRanges(days) {
  const parts = [];
  for (const d of days) {
    const last = parts[parts.length - 1];
    if (last && last[1] === d - 1) last[1] = d;
    else parts.push([d, d]);
  }
  const text = parts.map(([a, b]) => (a === b ? `${a}` : b === a + 1 ? `${a} and ${b}` : `${a} to ${b}`));
  return text.length > 1 ? `${text.slice(0, -1).join(', ')} and ${text[text.length - 1]}` : text[0] || '';
}

export function missingDays({ days, durationDays }) {
  const have = new Set(days.map((d) => d.day));
  return Array.from({ length: durationDays || 0 }, (_, i) => i + 1).filter((d) => !have.has(d));
}

function departureLine(d) {
  const seats = d.seatsLeft > 0 ? `${d.seatsLeft} seats left` : 'full';
  const price = env.showPublicPrices && d.price != null ? `, ${d.currency} ${d.price}` : '';
  const date = `${d.startDate.getUTCDate()} ${MONTHS[d.startDate.getUTCMonth()]} ${d.startDate.getUTCFullYear()}`;
  return `Departure ${date}: ${seats}${price}`;
}

/** Months named in a question, 1 to 12. "May" only counts as "in May", because it is also an ordinary word. */
export function monthsAsked(text) {
  const t = String(text || '').toLowerCase();
  return MONTHS.map((m, i) => (new RegExp(m === 'May' ? '\\b(?:in|for|during|of) may\\b' : `\\b${m.toLowerCase()}\\b`).test(t) ? i + 1 : 0)).filter(Boolean);
}

/** Departures in the months asked about, or the next ones when there are none, up to `max`. */
function departureLines(rows, months, line, max) {
  if (!rows.length) return ['No fixed departure dates are listed right now. Our team can advise on dates.'];
  const inMonth = months.length ? rows.filter((d) => months.includes(d.startDate.getUTCMonth() + 1)) : rows;
  if (inMonth.length) return inMonth.slice(0, max).map(line);
  return [`No fixed departures are listed in ${months.map((m) => MONTHS[m - 1]).join(' or ')}. The next ones are:`, ...rows.slice(0, 5).map(line)];
}

const upcoming = (now) => ({ status: { in: ['OPEN', 'LIMITED'] }, startDate: { gte: now } });

function trekToFacts(t) {
  return {
    kind: 'trek',
    slug: t.slug,
    title: t.title,
    href: t.country?.slug && t.region?.slug ? `/${t.country.slug}/${t.region.slug}/${t.slug}` : `/${t.slug}`,
    durationDays: t.durationDays,
    maxAltitudeM: t.maxAltitudeM,
    difficulty: t.difficulty,
    bestMonths: (t.bestMonths || []).map((m) => MONTHS[m - 1]).filter(Boolean),
    summary: t.summary,
    days: t.itineraryDays.map((d) => ({ day: d.dayNumber, title: d.title, altitude: d.altitude, description: d.description, stay: d.accommodation, meals: d.meals })),
    departures: t.departures,
    covers: { priceIncludes: t.pricing?.priceIncludes, priceExcludes: t.pricing?.priceExcludes },
  };
}

function tourToFacts(t) {
  const c = t.content && typeof t.content === 'object' ? t.content : {};
  return {
    kind: 'tour',
    slug: t.slug,
    title: t.title,
    href: `/tours/${t.slug}`,
    durationDays: Number(c.durationDays) || null,
    maxAltitudeM: null,
    difficulty: c.difficulty || null,
    bestMonths: [],
    summary: c.shortDescription,
    days: (Array.isArray(c.itinerary) ? c.itinerary : []).map((d, i) => ({
      day: Number(d.day || d.dayNumber) || i + 1,
      title: d.title || '',
      altitude: null,
      description: d.description,
      stay: typeof d.accommodation === 'string' ? d.accommodation : null,
      meals: null,
    })),
    departures: [],
    covers: { priceIncludes: c.included, priceExcludes: c.excluded },
  };
}

export async function loadFacts(places, { db = prisma, now = new Date() } = {}) {
  const slugs = (kind) => places.filter((p) => p.kind === kind).map((p) => p.slug);
  const [treks, tours] = await Promise.all([
    slugs('trek').length
      ? db.trek.findMany({
          where: { slug: { in: slugs('trek') }, visible: true, deletedAt: null },
          include: {
            itineraryDays: { orderBy: { dayNumber: 'asc' } },
            country: { select: { slug: true } },
            region: { select: { slug: true } },
            departures: { where: upcoming(now), orderBy: { startDate: 'asc' }, take: 60 },
          },
        })
      : [],
    slugs('tour').length ? db.tour.findMany({ where: { slug: { in: slugs('tour') }, visible: true } }) : [],
  ]);
  const facts = [...treks.map(trekToFacts), ...tours.map(tourToFacts)];
  return places.map((p) => facts.find((f) => f.slug === p.slug)).filter(Boolean);
}

/** One trek or tour as a note for the model, with more detail on what was asked about. */
export function factsToChunk(f, { topic, days, text } = {}) {
  const lines = [
    `${f.kind === 'tour' ? 'Tour' : 'Trek'}: ${f.title} (current details from our website)`,
    f.durationDays && `Duration: ${f.durationDays} days`,
    f.maxAltitudeM && `Max altitude: ${f.maxAltitudeM} m`,
    f.difficulty && `Difficulty: ${String(f.difficulty).toLowerCase()}`,
    f.bestMonths.length && `Best months: ${f.bestMonths.join(', ')}`,
    f.summary && `Summary: ${clip(f.summary, 300)}`,
  ];
  if (topic === 'itinerary') {
    const shown = days?.length ? f.days.filter((d) => days.includes(d.day)) : f.days;
    lines.push('Itinerary, day by day:');
    for (const d of shown) {
      const more = [clip(d.description, shown.length > 6 ? 160 : 320), d.stay && `Stay: ${d.stay}`, d.meals && `Meals: ${d.meals}`].filter(Boolean).join(' ');
      lines.push(`${dayLine(d)}${more ? `. ${more}` : ''}`);
    }
    const missing = missingDays(f);
    if (missing.length) lines.push(`Not described on our website: day ${dayRanges(missing)}.`);
  }
  if (topic === 'departures') {
    lines.push(...departureLines(f.departures, monthsAsked(text), departureLine, 10));
  }
  if (topic === 'included') lines.push(...trekFacts(f.covers));
  return { id: `live:${f.slug}`, entityType: f.kind, slug: f.slug, title: f.title, score: 1, metadata: { section: 'Current details', href: f.href }, content: lines.filter(Boolean).join('\n') };
}

/** Upcoming departures of every trek, for "Which trips leave in March?". */
export async function departuresChunk({ text, db = prisma, now = new Date() } = {}) {
  const rows = await db.departure.findMany({
    where: { ...upcoming(now), trek: { visible: true, deletedAt: null } },
    include: { trek: { select: { title: true } } },
    orderBy: { startDate: 'asc' },
    take: 400,
  });
  return {
    id: 'live:departures',
    entityType: 'departures',
    slug: null,
    title: 'Upcoming departures',
    score: 1,
    metadata: { section: 'Current details', href: null },
    content: ['Upcoming departures (current)', ...departureLines(rows, monthsAsked(text), (d) => `${d.trek.title}. ${departureLine(d)}`, 40)].join('\n'),
  };
}
