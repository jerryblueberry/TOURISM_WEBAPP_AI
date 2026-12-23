# Chatbot ops runbook

Copy-paste commands for local dev and Docker smoke tests. **No secrets in this file** — set `GROQ_API_KEY` in `backend/.env` only.

See also [`docs/CHATBOT_RAG.md`](../docs/CHATBOT_RAG.md).

---

## Prerequisites

```bash
# from repo root
npx pnpm@9 install
docker compose up -d db   # or local Postgres
npx pnpm@9 db:deploy
npx pnpm@9 db:seed
```

Backend env (example keys only):

```bash
# backend/.env — values are yours; do not commit
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-20b
GROQ_FALLBACK_MODEL=llama-3.1-8b-instant
EMBEDDING_MODEL=Xenova/all-MiniLM-L6-v2
EMBEDDING_DIMS=384
CHATBOT_VECTOR_BACKEND=pgvector
CHATBOT_VECTOR_DIR=data/vectorstore
```

Start API:

```bash
npx pnpm@9 dev
# backend http://localhost:4000
```

---

## Status

```bash
curl -s http://localhost:4000/api/chatbot/status | jq .
```

Expected fields today: `success`, `groqConfigured`, `model`, `vectorDir`.  
After M8+: index stats, embedding model, rate limit config.

---

## Ingest (rebuild knowledge index)

**CLI (today):**

```bash
cd backend && pnpm chatbot:ingest
```

**Docker prod (from DEPLOY.md pattern):**

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod exec backend node scripts/ingest-chatbot.js
```

**Admin (auth required)** — obtain session cookie after admin login, then:

```bash
curl -s -X POST http://localhost:4000/api/chatbot/ingest \
  -H 'Cookie: YOUR_ADMIN_SESSION_COOKIE'
```

After M2: ingest enqueues via pg-boss (HTTP returns quickly).

**Future flags:**

```bash
pnpm chatbot:ingest --full
pnpm chatbot:ingest --entity=trek
```

---

## Ask (JSON)

```bash
curl -s -X POST http://localhost:4000/api/chatbot/ask \
  -H 'Content-Type: application/json' \
  -d '{"message":"How hard is the Everest Classic Trek and what is the max altitude?"}' | jq .
```

Optional `k` (today max 8 in route schema):

```bash
curl -s -X POST http://localhost:4000/api/chatbot/ask \
  -H 'Content-Type: application/json' \
  -d '{"message":"Best season for Everest Classic?","k":5}' | jq .
```

---

## Ask (stream) — after M6

```bash
curl -N -X POST http://localhost:4000/api/chatbot/ask/stream \
  -H 'Content-Type: application/json' \
  -d '{"message":"How hard is Everest Classic?","trekSlug":"everest-classic-trek"}'
```

Use a **real** `trekSlug` from your DB (`pnpm` seed / admin treks list).

---

## Eval — after M10

```bash
cd backend && pnpm chatbot:eval
pnpm chatbot:eval --tag=baseline
```

---

## Tests

```bash
npx pnpm@9 test
```

---

## Troubleshooting

| Symptom | Check |
|---------|--------|
| 503 on `/ask` | `groqConfigured: false` — set `GROQ_API_KEY` |
| Empty / generic answers | Run ingest; verify treks `visible: true` |
| Slow first question | Xenova model cold start — wait or add warm-up (M14) |
| 429 | Rate limit (M8) — back off or raise limit in dev only |

---

## Module entrypoints

| Concern | File |
|---------|------|
| Routes | `backend/src/modules/chatbot/chatbot.routes.js` |
| RAG | `backend/src/modules/chatbot/rag.js` |
| Ingest | `backend/src/modules/chatbot/ingest.js` → `backend/scripts/ingest-chatbot.js` |
| Config | `backend/src/modules/chatbot/config.js` |