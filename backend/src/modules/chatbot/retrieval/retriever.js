import { getChatbotConfig } from '../config.js';
import { getEmbeddings } from '../embeddings.js';
import { getVectorStore } from '../stores/index.js';
import { reciprocalRankFusion, mmr } from './rrf.js';
import { CONTACT_INTENT } from '../generation/contact.js';

const FOLLOW_UP = /\b(it|its|this|that|those|there|them|they|same|also|what about|how about)\b/i;

/**
 * "How long is it?" only makes sense with what was asked before, so the previous question is added to the search.
 * Done without a model call: every one of those counts towards the daily AI limit.
 */
export function searchQuery(question, history = [], page) {
  const followUp = FOLLOW_UP.test(question) || String(question).trim().split(/\s+/).length < 5;
  if (!followUp || CONTACT_INTENT.test(question)) return question;
  // On a trek or region page, "this trek" is the page itself.
  if (page?.slug && /\b(this|here)\b/i.test(question)) return question;
  const previous = [...history].reverse().find((m) => m.role === 'user' && !CONTACT_INTENT.test(m.content));
  return previous ? `${String(previous.content).slice(0, 300)} ${question}` : question;
}

const ITINERARY_INTENT = /\b(itinerary|day by day|day-by-day|daily (?:plan|schedule)|schedule|first (?:\w+ )?days?|last (?:\w+ )?days?|each day|day \d{1,2})\b/i;

/** Which parts of a trek or tour page an itinerary question needs, or [] for any other question. */
export function itinerarySections(question) {
  if (!ITINERARY_INTENT.test(question)) return [];
  const days = [...String(question).matchAll(/\bday (\d{1,2})\b/gi)].slice(0, 2).map((m) => `Itinerary Day ${Number(m[1])}`);
  return ['Itinerary overview', 'Itinerary', ...days];
}

export async function retrieve({ question, trekSlug, entityTypes, history = [], k, page } = {}) {
  const cfg = getChatbotConfig();
  const topK = k || cfg.topK;
  const timingsMs = {};
  const t0 = Date.now();

  const rewritten = searchQuery(question, history, page);
  timingsMs.rewrite = Date.now() - t0;

  // Prefer company knowledge for location/contact questions
  let effectiveTypes = entityTypes;
  if (!effectiveTypes?.length && CONTACT_INTENT.test(rewritten)) {
    effectiveTypes = undefined; // still search all, but boost company below
  }

  const tEmbed = Date.now();
  const pageLabel = page?.slug ? String(page.slug).replace(/-/g, ' ') : '';
  const embedQuery =
    CONTACT_INTENT.test(rewritten)
      ? `${rewritten} Yatra Himalaya office address Kathmandu Nepal contact phone email`
      : pageLabel && /\b(this|here|it)\b/i.test(rewritten)
        ? `${rewritten} ${pageLabel}`
        : rewritten;
  const embedding = await getEmbeddings().embedQuery(embedQuery);
  timingsMs.embed = Date.now() - tEmbed;

  const store = getVectorStore();
  const opts = { k: 20, trekSlug, entityTypes: effectiveTypes };

  const tVec = Date.now();
  const vectorHits = await store.similaritySearch(embedding, opts);
  timingsMs.vector = Date.now() - tVec;

  const tKw = Date.now();
  const keywordHits = await store.keywordSearch(rewritten, opts);
  timingsMs.keyword = Date.now() - tKw;

  let fused = reciprocalRankFusion([vectorHits, keywordHits], { limit: 12 });
  if (CONTACT_INTENT.test(rewritten)) {
    fused = fused
      .map((c) =>
        c.entityType === 'company'
          ? { ...c, rrfScore: (c.rrfScore || 0) + 0.15 }
          : c
      )
      .sort((a, b) => (b.rrfScore || 0) - (a.rrfScore || 0));
  }
  if (page?.kind && page.kind !== 'home' && (page.slug || page.path)) {
    fused = fused
      .map((c) => {
        const href = c.metadata?.href || '';
        const onPage = c.slug === page.slug || href === page.path;
        return onPage ? { ...c, rrfScore: (c.rrfScore || 0) + 0.12 } : c;
      })
      .sort((a, b) => (b.rrfScore || 0) - (a.rrfScore || 0));
  }
  // Answers the team wrote themselves win ties against automatically read website content.
  fused = fused
    .map((c) => (c.entityType === 'custom' ? { ...c, rrfScore: (c.rrfScore || 0) + 0.01 } : c))
    .sort((a, b) => (b.rrfScore || 0) - (a.rrfScore || 0));
  let reranked = fused;

  if (cfg.rerank && fused.length) {
    // Lightweight lexical rerank proxy (cross-encoder optional later)
    const qTerms = new Set(rewritten.toLowerCase().split(/\W+/).filter(Boolean));
    reranked = fused
      .map((c) => {
        const text = `${c.title} ${c.content}`.toLowerCase();
        const overlap = [...qTerms].filter((t) => text.includes(t)).length;
        return { ...c, score: (c.rrfScore || 0) + overlap * 0.01 };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  } else {
    reranked = mmr(fused, { limit: topK });
  }

  // Itinerary questions get the itinerary itself, of the page being read or else of the best match.
  const sections = itinerarySections(question);
  if (sections.length) {
    const slug = trekSlug || (page?.kind === 'tour' ? page.slug : null) || reranked.find((c) => ['trek', 'tour'].includes(c.entityType))?.slug;
    const found = slug ? await store.sectionChunks(slug, sections, 4) : [];
    const ids = new Set(found.map((c) => c.id));
    if (found.length) reranked = [...found.map((c) => ({ ...c, score: 1 })), ...reranked.filter((c) => !ids.has(c.id))].slice(0, topK + 1);
  }

  const best = reranked[0]?.score ?? reranked[0]?.rrfScore ?? 0;
  const belowThreshold = !reranked.length || best < cfg.similarityThreshold;

  return {
    query: rewritten,
    chunks: belowThreshold ? [] : reranked,
    empty: belowThreshold,
    debug: {
      vectorHits: vectorHits.slice(0, 5).map((h) => ({ id: h.id, score: h.score, title: h.title })),
      keywordHits: keywordHits.slice(0, 5).map((h) => ({ id: h.id, score: h.score, title: h.title })),
      fused: fused.slice(0, 5).map((h) => ({ id: h.id, rrfScore: h.rrfScore, title: h.title })),
      reranked: reranked.slice(0, 5).map((h) => ({ id: h.id, score: h.score ?? h.rrfScore, title: h.title })),
      timingsMs,
      belowThreshold,
    },
  };
}
