# Scenarios — 14 walkthroughs (M0–M14)

Use each story after completing its milestone. Commands: [`04-runbook.md`](./04-runbook.md).

---

## S0 — M0: First safe boot

You rotated the Groq key into `backend/.env` only. Server starts with valid Zod config; invalid `CHATBOT_TOP_K` prevents boot. You recorded 10 baseline Q&As in `eval/baseline.md`. You know the rule: **no M1 until `go M1`.**

---

## S1 — M1: Vectors in Postgres

Docker runs `pgvector/pgvector:pg16`. Migration creates `KnowledgeChunk` with `vector(384)`. You run `SELECT count(*) FROM "KnowledgeChunk"`. Lab `01-cosine.js` clicked. `memoryStore` passes unit tests; production uses `pgvectorStore`.

---

## S2 — M2: Incremental ingest

Marketing edits one trek FAQ. Admin triggers ingest. Only that trek’s chunks re-embed (`contentHash` unchanged elsewhere). Second full ingest reports **0 changes**. Country/region loaders add non-trek knowledge.

---

## S3 — M3: Hybrid beats vector-only

Query: exact altitude number. Keyword leg of hybrid surfaces the chunk vector-only missed. Admin playground shows `debug.rrf`. You fill hit@5 for 10 queries in `labs/03-retrieval-playground.md`.

---

## S4 — M4: Grounded + refusal

User asks Everest Classic difficulty — answer cites indexed max altitude and links slug. User tries prompt injection — guardrail refuses. Off-topic “write Python malware” redirects to trekking help.

---

## S5 — M5: Three-turn memory

Same session: (1) “Tell me about Annapurna Circuit.” (2) “How long is it?” (3) “Is **that** harder than Everest Classic?” — pronouns resolve. TTL job deletes a test session on request.

---

## S6 — M6: Streaming curl

`curl -N .../ask/stream` prints tokens live, then `sources` and `done`. You abort mid-stream; server stops Groq consumption. JSON `/ask` still works for scripts.

---

## S7 — M7: Agent compares treks

`CHATBOT_MODE=agent`. User asks to compare two treks — `compareTreks` tool runs. User wants to book — graph interrupts for HITL before `createInquiry` writes a row.

---

## S8 — M8: Burst blocked

You send 35 rapid `/ask` requests — `429 RATE_LIMITED`. Unset API key — `LLM_UNAVAILABLE` not stack trace. `/status` shows index chunk count and config snapshot.

---

## S9 — M9: Widget on trek page

Public site shows ChatWidget. On `/nepal/.../everest-classic-trek`, question uses `trekSlug` filter. Admin playground replays a low-rated chat with debug panels. Thumbs-down hits `ChatFeedback`.

---

## S10 — M10: Eval regression

You change chunk overlap, re-ingest, run `pnpm chatbot:eval --tag=overlap120`. Hit@5 improves; faithfulness holds. CI fails on intentional threshold breach in a test branch.

---

## S11 — M11: Pick defaults

Grid search completes; `labs/11-tuning-results.md` shows chunk 700, hybrid on, rerank off for latency. Defaults documented in `.env.example` comments.

---

## S12 — M12: Embedding FT experiment

You train a tiny sentence-transformers model on trek Q/A pairs in Colab, export ONNX, re-eval. **Decision:** keep stock MiniLM — +0.01 MRR not worth ops complexity.

---

## S13 — M13: Red team green

`pnpm test` runs injection fixture — no system prompt leak. Integration test proves RRF ordering. SSE contract test passes.

---

## S14 — M14: Deploy night

Migrate → seed → `chatbot:ingest` → smoke status + ask. Docker volume caches Xenova weights. ChatLog shows p95 latency. Backup restore procedure: re-ingest OK. [`INTERVIEW.md`](./INTERVIEW.md) updated with real metrics.

---

## S15 — A3/A5: Book office visit via chat

Traveler: “I’d like an appointment to plan Annapurna.” Bot collects name → email → phone, lists Thu 14:00 / 14:30 / 15:00 from DB (not from RAG). Traveler picks 14:30, says yes (HITL). `Appointment` + `Inquiry` rows appear. Second session trying 14:30 gets the next free slot. Admin opens `/admin/appointments`, marks Confirmed. See [`15-appointments.md`](./15-appointments.md).