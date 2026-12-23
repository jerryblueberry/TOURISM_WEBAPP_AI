# M1 — Core concepts (embeddings, vectors, RAG)

**Milestone:** M1 — pgvector schema  
**Lab:** [`labs/01-cosine.js`](./labs/01-cosine.js)

---

## What & why

RAG answers from **your trek content**, not the LLM’s parametric memory. That requires: (1) turning text into **vectors**, (2) finding **nearby** vectors at query time, (3) stuffing results into a **grounded** prompt.

| Concept | Why it matters for Yatra Himalaya |
|---------|-----------------------------------|
| **Embedding** | Same meaning → similar direction in 384-D space |
| **Cosine similarity** | Compare directions (scale-invariant) |
| **ANN / HNSW** | Fast approximate search in Postgres at scale |
| **Chunk** | Small passages improve retrieval precision |
| **RAG** | Retrieve → augment prompt → generate |
| **Grounding** | “Answer only from CONTEXT” reduces invented prices/permits |
| **pgvector** | One DB for treks + vectors + chat history (multi-instance safe) |
| **384 dims** | Output size of `Xenova/all-MiniLM-L6-v2` — must match SQL `vector(384)` |

---

## Where in the code

| Piece | Path |
|-------|------|
| Embeddings (today) | `backend/src/modules/chatbot/embeddings.js` |
| Dims in config | `backend/src/modules/chatbot/config.js` → `EMBEDDING_DIMS` (default 384) |
| Vector store (today) | `backend/src/modules/chatbot/vectorstore.js` |
| Vector store (target) | `backend/src/modules/chatbot/stores/pgvectorStore.js`, `memoryStore.js`, `interface.js` |
| RAG orchestration | `backend/src/modules/chatbot/rag.js` |

---

## How it works

```
Trek text → chunk → embed (384 floats) → store in KnowledgeChunk
Question  → embed query → ANN top-k → concatenate CONTEXT → Groq LLM → answer
```

**Why not Groq for embeddings?** Groq is LLM inference only; we run **local ONNX** via `@xenova/transformers` (no extra API cost, works offline after model cache).

**Why pgvector vs `docs.json`?** JSON + in-memory store is fine for demos; production needs **shared index**, **FTS hybrid**, and **no full reload per instance**.

---

## Try it

```bash
node learn/labs/01-cosine.js
cd backend && pnpm chatbot:ingest   # after M1+: writes KnowledgeChunk rows
```

Inspect normalized vectors in `embeddings.js` (`pooling: 'mean', normalize: true`) — cosine ≈ dot product when normalized.

---

## Break it

- Change `EMBEDDING_DIMS` to `256` without re-embedding → insert/search mismatch (M1 migration must match model).
- Empty index → RAG still runs but CONTEXT says “No matching trek knowledge”.

---

## Check yourself

1. What is the default embedding model name in config?
2. Why use cosine instead of Euclidean distance on normalized vectors?
3. What does HNSW trade off?
4. Why chunk long trek pages instead of one doc per trek?
5. What happens if vector dimension ≠ SQL column dimension?

---

## Further reading

- [pgvector docs](https://github.com/pgvector/pgvector)
- [`learn/03-retrieval.md`](./03-retrieval.md) — hybrid search
- Master plan §1 honest constraints