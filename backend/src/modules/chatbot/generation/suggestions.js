import { getPlaces } from '../retrieval/places.js';
import { loadFacts } from '../retrieval/liveFacts.js';

/** Questions we know we can answer, and pages that exist, for when we could not answer the one asked. */
const ALWAYS = ['Which trek is best for beginners?', 'Can I rent trekking gear?', 'Where is your office?'];

export function questionsFor(facts) {
  const name = facts.title;
  return [
    facts.days.length && `What is the itinerary of the ${name}?`,
    facts.difficulty && `How difficult is the ${name}?`,
    facts.bestMonths.length && `When is the best season for the ${name}?`,
  ].filter(Boolean);
}

/** chunks: the closest content found, even when it did not answer the question. */
export async function suggest({ asked, chunks = [] } = {}) {
  const facts = asked?.places?.length ? await loadFacts(asked.places.slice(0, 1)).catch(() => []) : [];
  if (facts.length) return { questions: [...questionsFor(facts[0]).slice(0, 2), ALWAYS[2]], pages: [{ title: facts[0].title, href: facts[0].href }] };

  const slug = chunks.find((c) => ['trek', 'tour'].includes(c.entityType))?.slug;
  const near = slug ? (await getPlaces().catch(() => [])).find((p) => p.slug === slug) : null;
  return { questions: near?.days ? [ALWAYS[0], `What is the itinerary of the ${near.title}?`, ALWAYS[2]] : ALWAYS, pages: [] };
}
