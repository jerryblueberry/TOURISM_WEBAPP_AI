# M2 — Ingestion (loaders, chunking, upsert)

**Milestone:** M2 — Ingestion pipeline

---

## What & why

The chatbot is only as good as **what is indexed**. Ingestion **loads published content** from Prisma, **chunks** it for retrieval, **embeds** batches, and **upserts** into the vector store. **contentHash** avoids re-embedding unchanged text (faster admin rebuilds).

---

## Where in the code

| Piece | Path |
|-------|------|
| Today — trek-only ingest | `backend/src/modules/chatbot/ingest.js` |
| CLI entry | `backend/scripts/ingest-chatbot.js` |
| Rebuild store | `backend/src/modules/chatbot/vectorstore.js` → `rebuildVectorStore` |
| Admin route | `backend/src/modules/chatbot/chatbot.routes.js` → `POST /ingest` |
| Target package | `backend/src/modules/chatbot/ingest/index.js`, `loaders.js`, `chunker.js` |
| Chunk settings | `config.js` → `CHATBOT_CHUNK_SIZE` (700), `CHATBOT_CHUNK_OVERLAP` (100) |
| Jobs (async rebuild) | `backend/src/modules/jobs/` (pg-boss enqueue) |

Today: `RecursiveCharacterTextSplitter` with hardcoded 900/120 in `ingest.js`. M2 aligns splitter with **config** and adds **multi-entity loaders**.

---

## How it works

```
Prisma (visible treks, regions, FAQs, …)
  → loader builds Document + metadata (entityType, slug, title, href)
  → context header prefix per chunk (section label)
  → splitter
  → embed batch (32)
  → upsert by contentHash → KnowledgeChunk (M1+)
```

**Metadata contract:** `entityType`, `entityId`, `slug`, `title`, `href`, `section` — used in citations (M4) and filters (M3).

---

## Try it

```bash
cd backend && pnpm chatbot:ingest
# future: pnpm chatbot:ingest --full
# future: pnpm chatbot:ingest --entity=trek
```

Authenticated admin: `POST /api/chatbot/ingest` with session cookie (see runbook).

---

## Break it

- Set all treks `visible: false` → ingest yields **0 chunks** → ask returns empty context.
- Edit one FAQ → second ingest should change **only** hashes for that entity (M2 DoD).

---

## Check yourself

1. What metadata fields does each chunk carry?
2. Why overlap between chunks?
3. What triggers debounced re-ingest on trek publish?
4. Difference between `--full` and incremental ingest?
5. Where does embedding happen relative to Prisma reads?

---

## Further reading

- [`learn/01-concepts.md`](./01-concepts.md)
- LangChain `RecursiveCharacterTextSplitter`
- Master plan M2 checklist