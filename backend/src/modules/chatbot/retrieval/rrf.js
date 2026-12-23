/**
 * Reciprocal Rank Fusion: score = Σ 1/(k + rank)
 */
export function reciprocalRankFusion(rankLists, { k = 60, limit = 12 } = {}) {
  const scores = new Map();
  const docs = new Map();

  for (const list of rankLists) {
    list.forEach((item, index) => {
      const id = item.id;
      const add = 1 / (k + index + 1);
      scores.set(id, (scores.get(id) || 0) + add);
      if (!docs.has(id)) docs.set(id, item);
    });
  }

  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id, score]) => ({ ...docs.get(id), rrfScore: score }));
}

/** Maximal Marginal Relevance helper for diversity */
export function mmr(candidates, { lambda = 0.7, limit = 5 } = {}) {
  if (!candidates.length) return [];
  const selected = [];
  const remaining = [...candidates];
  selected.push(remaining.shift());
  while (selected.length < limit && remaining.length) {
    let bestIdx = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const rel = remaining[i].score ?? remaining[i].rrfScore ?? 0;
      const red = Math.max(
        ...selected.map((s) => {
          // token Jaccard as cheap diversity proxy when no embeddings on hand
          const a = new Set(String(s.content).toLowerCase().split(/\W+/));
          const b = new Set(String(remaining[i].content).toLowerCase().split(/\W+/));
          const inter = [...a].filter((t) => b.has(t)).length;
          return inter / Math.max(a.size + b.size - inter, 1);
        })
      );
      const score = lambda * rel - (1 - lambda) * red;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    selected.push(remaining.splice(bestIdx, 1)[0]);
  }
  return selected;
}
