import { getChatbotConfig } from '../config.js';
import { getEmbeddings } from '../embeddings.js';
import { getVectorStore } from '../stores/index.js';
import { reciprocalRankFusion, mmr } from './rrf.js';
import { CONTACT_INTENT } from '../generation/contact.js';
import { topicById } from './topics.js';
import { departuresChunk, factsToChunk, loadFacts } from './liveFacts.js';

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

const byRrf = (a, b) => (b.rrfScore || 0) - (a.rrfScore || 0);
const boost = (chunks, amount, when) => chunks.map((c) => (when(c) ? { ...c, rrfScore: (c.rrfScore || 0) + amount } : c)).sort(byRrf);

/** Current details of the treks or tours in the question, read from the database. */
async function liveChunks(asked) {
  if (!asked) return { facts: [], chunks: [] };
  try {
    const facts = asked.places.length ? await loadFacts(asked.places) : [];
    const chunks = facts.map((f) => factsToChunk(f, asked));
    if (!facts.length && asked.topic === 'departures') chunks.push(await departuresChunk({ text: asked.text }));
    return { facts, chunks };
  } catch (err) {
    console.error('[chatbot] live details unavailable:', err.message);
    return { facts: [], chunks: [] };
  }
}

/** `asked` is the result of understand(). Without it (admin drafting tools) this is a plain search. */
export async function retrieve({ question, asked, trekSlug, entityTypes, history = [], k, page } = {}) {
  const cfg = getChatbotConfig();
  const topK = k || cfg.topK;
  const timingsMs = {};

  const names = asked?.places.map((p) => p.title).join(' ') || '';
  const text = asked?.text || question;
  // With the trek known there is nothing to look up in earlier messages.
  const query = names ? text : searchQuery(text, history, page);
  const isContact = CONTACT_INTENT.test(query);

  const tEmbed = Date.now();
  const pageLabel = !names && page?.slug && /\b(this|here|it)\b/i.test(query) ? String(page.slug).replace(/-/g, ' ') : '';
  const extra = isContact ? 'Yatra Himalaya office address Kathmandu Nepal contact phone email' : names || pageLabel;
  const [embedding, live] = await Promise.all([getEmbeddings().embedQuery(extra ? `${query} ${extra}` : query), liveChunks(asked)]);
  timingsMs.embed = Date.now() - tEmbed;

  const store = getVectorStore();
  // Keep to the trek that was asked about, which is not always the page being read.
  const only = asked ? (asked.places.length === 1 && asked.places[0].kind === 'trek' ? asked.places[0].slug : undefined) : trekSlug;
  const opts = { k: 20, trekSlug: only, entityTypes };

  const tSearch = Date.now();
  const [vectorHits, keywordHits] = await Promise.all([store.similaritySearch(embedding, opts), store.keywordSearch(names ? `${query} ${names}` : query, opts)]);
  timingsMs.search = Date.now() - tSearch;

  let fused = reciprocalRankFusion([vectorHits, keywordHits], { limit: 12 });
  if (isContact) fused = boost(fused, 0.15, (c) => c.entityType === 'company');
  const slugs = asked?.places.map((p) => p.slug) || [];
  if (slugs.length) {
    fused = boost(fused, 0.12, (c) => slugs.includes(c.slug));
  } else if (page?.kind && page.kind !== 'home' && !(asked && ['trek', 'tour'].includes(page.kind)) && (page.slug || page.path)) {
    fused = boost(fused, 0.12, (c) => c.slug === page.slug || c.metadata?.href === page.path);
  }
  // Company-wide questions (payment, team, safety) are answered by our own page on the subject.
  const about = asked && !slugs.length ? topicById(asked.topic)?.pages : null;
  if (about) fused = boost(fused, 0.1, (c) => c.entityType === 'page' && about.includes(c.slug));
  // Answers the team wrote themselves win ties against automatically read website content.
  fused = boost(fused, 0.01, (c) => c.entityType === 'custom');

  let reranked;
  if (cfg.rerank && fused.length) {
    // Lightweight lexical rerank proxy (cross-encoder optional later)
    const qTerms = new Set(query.toLowerCase().split(/\W+/).filter(Boolean));
    reranked = fused
      .map((c) => {
        const content = `${c.title} ${c.content}`.toLowerCase();
        const overlap = [...qTerms].filter((t) => content.includes(t)).length;
        return { ...c, score: (c.rrfScore || 0) + overlap * 0.01 };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  } else {
    reranked = mmr(fused, { limit: topK });
  }

  const best = reranked[0]?.score ?? reranked[0]?.rrfScore ?? 0;
  const belowThreshold = !reranked.length || best < cfg.similarityThreshold;
  // Current details go first and take the place of the weakest search results.
  const found = belowThreshold ? [] : reranked;
  const chunks = [...live.chunks, ...found.slice(0, Math.max(topK + 1 - live.chunks.length, 2))];

  return {
    query,
    chunks,
    facts: live.facts,
    empty: !chunks.length,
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
