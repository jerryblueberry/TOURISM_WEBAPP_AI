import { prisma } from '../../../lib/prisma.js';
import { dayRanges, missingDays } from '../retrieval/liveFacts.js';
import { matchPlaces, toPlace } from '../retrieval/places.js';

/** Whether a team answer is about a page: it links to it, or it names that trek or tour. */
export function isAbout(entry, page) {
  if (entry.href && entry.href === page.href) return true;
  if (!['trek', 'tour'].includes(page.entityType)) return false;
  const place = toPlace({ kind: page.entityType, slug: page.slug, title: page.title });
  const { places } = matchPlaces(`${entry.question} ${entry.answer}`, [place]);
  if (!places.length) return false;
  // Every distinctive word of the name must be there: "Everest" alone could be any Everest trek.
  const text = ` ${`${entry.question} ${entry.answer}`.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
  return [...place.names, ...place.shared].every((w) => text.includes(` ${w} `));
}

/** After pages change, mark the team answers about them so an old answer does not contradict the website. */
export async function flagAnswers(changes, db = prisma) {
  const pages = changes.filter((c) => c.change !== 'new' && c.entityType !== 'custom' && c.entityType !== 'company');
  if (!pages.length) return 0;
  const entries = await db.knowledgeEntry.findMany({ where: { active: true } });
  let flagged = 0;
  for (const entry of entries) {
    const page = pages.find((p) => isAbout(entry, p));
    if (!page) continue;
    const checkReason = page.change === 'removed' ? `“${page.title}” is no longer on the website.` : `“${page.title}” was changed on the website.`;
    await db.knowledgeEntry.update({ where: { id: entry.id }, data: { checkReason } });
    flagged += 1;
  }
  return flagged;
}

/** Treks whose day-by-day itinerary is not complete on the website. */
export async function itineraryGaps(db = prisma) {
  const treks = await db.trek.findMany({
    where: { visible: true, deletedAt: null },
    select: { id: true, title: true, durationDays: true, itineraryDays: { select: { dayNumber: true } } },
    orderBy: { title: 'asc' },
  });
  return treks
    .map((t) => {
      const missing = missingDays({ days: t.itineraryDays.map((d) => ({ day: d.dayNumber })), durationDays: t.durationDays });
      return { id: t.id, title: t.title, total: t.durationDays, missing: missing.length, days: dayRanges(missing) };
    })
    .filter((t) => t.missing);
}
