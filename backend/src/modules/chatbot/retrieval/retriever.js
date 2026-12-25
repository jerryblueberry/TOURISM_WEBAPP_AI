import { getChatbotConfig } from '../config.js';
import { getEmbeddings } from '../embeddings.js';
import { getVectorStore } from '../stores/index.js';
import { getChatModel } from '../llm.js';
import { reciprocalRankFusion, mmr } from './rrf.js';

const FOLLOW_UP = /\b(it|this|that|those|there|them|same|also|what about)\b/i;

async function maybeRewriteQuery(question, history = []) {
  if (!history.length) return question;
  // A complete question does not need a second model call.
  if (!FOLLOW_UP.test(question) && String(question).trim().split(/\s+/).length >= 5) return question;
  try {
    const llm = getChatModel({ temperature: 0 });
    const res = await llm.invoke([
      {
        role: 'system',
        content:
          'Rewrite the follow-up question into a standalone search query using chat history. Return only the query.',
      },
      {
        role: 'user',
        content: `History:\n${history.map((m) => `${m.role}: ${m.content}`).join('\n')}\n\nFollow-up: ${question}`,
      },
    ]);
    const text = typeof res.content === 'string' ? res.content : String(res.content);
    return text.trim() || question;
  } catch {
    return question;
  }
}

const CONTACT_INTENT =
  /\b(where|location|located|address|office|hq|headquarters|based|contact|phone|email|whatsapp|call you|visit you)\b/i;

export async function retrieve({ question, trekSlug, entityTypes, history = [], k, page } = {}) {
  const cfg = getChatbotConfig();
  const topK = k || cfg.topK;
  const timingsMs = {};
  const t0 = Date.now();

  const rewritten = await maybeRewriteQuery(question, history);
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
