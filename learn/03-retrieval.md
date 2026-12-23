# M3 — Retrieval (hybrid, RRF, rerank, filters)

**Milestone:** M3 — Retrieval  
**Lab:** [`labs/03-retrieval-playground.md`](./labs/03-retrieval-playground.md)

---

## What & why

Pure vector search misses **exact tokens** (trek codes, altitude numbers). **Hybrid** retrieval combines:

- **Dense:** pgvector cosine / L2 ANN (semantic)
- **Sparse:** Postgres `tsvector` FTS (keyword)
- **RRF:** Reciprocal Rank Fusion merges two ranked lists without score calibration
- **Rerank:** cross-encoder rescores top candidates (`CHATBOT_RERANK=true`)
- **Filters:** `trekSlug`, `entityTypes` for trek-page widget context
- **Rewrite:** short follow-up questions expanded using chat history

---

## Where in the code

| Piece | Path |
|-------|------|
| Today (vector only) | `backend/src/modules/chatbot/vectorstore.js` → `similaritySearch` |
| Used by RAG | `backend/src/modules/chatbot/rag.js` |
| Target retriever | `backend/src/modules/chatbot/retrieval/retriever.js` |
| RRF helper | `backend/src/modules/chatbot/retrieval/rrf.js` |
| Rerank | `backend/src/modules/chatbot/retrieval/rerank.js` + `config.js` `CHATBOT_RERANK_MODEL` |
| Threshold | `CHATBOT_SIMILARITY_THRESHOLD`, `CHATBOT_TOP_K` |
| Store queries | `backend/src/modules/chatbot/stores/pgvectorStore.js` |

---

## How it works

```
query → embed → vector top 20 ─┐
query → FTS      keyword top 20 ┴→ RRF → top 12 → [optional rerank] → k chunks + debug
```

Return shape (target): `{ chunks, debug: { vectorHits, keywordHits, rrf, rerankScores } }`.

**MMR** (maximal marginal relevance): optional diversity helper — document in retriever when near-duplicate chunks dominate.

---

## Try it

Fill [`labs/03-retrieval-playground.md`](./labs/03-retrieval-playground.md) with 10 queries after M3 ships.

```bash
curl -s -X POST localhost:4000/api/chatbot/ask \
  -H 'content-type: application/json' \
  -d '{"message":"Everest Classic max altitude","k":5}'
```

---

## Break it

- `CHATBOT_RERANK=true` on cold CPU → latency spike (warm ONNX cross-encoder).
- Wrong `trekSlug` filter → **empty** context despite global index having data.

---

## Check yourself

1. Why RRF instead of averaging vector + BM25 scores?
2. What does `CHATBOT_TOP_K` control vs rerank output k?
3. When does hybrid beat vector-only? (name 2 query types)
4. Where is similarity threshold applied?
5. What goes in `debug` for the admin playground?

---

## Further reading

- [`learn/labs/03-retrieval-playground.md`](./labs/03-retrieval-playground.md)
- Microsoft RRF paper (conceptual)
- Master plan M3 DoD