# Chatbot + RAG (ops cheat sheet)

Single-company trek chatbot for **Yatra Himalaya** — Groq LLM + local Xenova embeddings + Postgres **pgvector** hybrid retrieval.

## Learning path

| Doc | Purpose |
|-----|---------|
| [**CHATBOT_MASTER_PLAN.md**](../CHATBOT_MASTER_PLAN.md) | M0–M14 milestones, architecture, DoD |
| [**learn/README.md**](../learn/README.md) | Curriculum map + study loop |
| [**learn/04-runbook.md**](../learn/04-runbook.md) | Copy-paste commands |
| [**eval/baseline.md**](../eval/baseline.md) | Baseline Q&A snapshot |

## Module layout

```
backend/src/modules/chatbot/
  config.js embeddings.js llm.js rag.js chatbot.routes.js
  guardrails.js cache.js rateLimit.js errors.js
  stores/          # pgvector + memory test double
  ingest/          # loaders + pipeline
  retrieval/       # hybrid RRF + mmr
  generation/      # grounded answers
  agent/           # LangGraph-style tools
  memory/          # ChatSession window
```

## Env (never commit secrets)

`backend/.env` — see `backend/.env.example`. Rotate any key that was pasted in chat.

## Commands

```bash
cd backend && pnpm chatbot:ingest          # incremental
cd backend && pnpm chatbot:ingest --full
cd backend && pnpm chatbot:eval --tag=dev --retrieval-only
cd backend && pnpm test

curl -s http://localhost:4000/api/chatbot/status
curl -s -X POST http://localhost:4000/api/chatbot/ask \
  -H 'Content-Type: application/json' \
  -d '{"message":"How hard is the Everest Classic Trek?","trekSlug":"everest-classic-trek"}'
curl -sN -X POST http://localhost:4000/api/chatbot/ask/stream \
  -H 'Content-Type: application/json' \
  -d '{"message":"How hard is Everest Classic?"}'
```

Admin UI: `/admin/chatbot` · Public widget on site layout.

After deploy: migrate/push → seed → `chatbot:ingest` → smoke `/api/chatbot/status`.
