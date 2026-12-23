# M0 — Roadmap & how to study

**Milestone:** M0 — Security, env, baseline  
**Pair with:** [`CHATBOT_MASTER_PLAN.md`](../CHATBOT_MASTER_PLAN.md) §0–§3

---

## What & why

You need a **single ordered path** from “toy RAG in one file” to a production chatbot (pgvector, hybrid retrieval, agents, evals). M0 does not add features; it **locks rules**, **validates configuration**, and **records a baseline** so every later milestone can be measured.

---

## Where in the code

| Piece | Path | Today |
|-------|------|--------|
| Zod env | `backend/src/modules/chatbot/config.js` | ✓ |
| Boot wiring | `backend/src/config/env.js` | calls `loadChatbotConfig` |
| Error codes | `backend/src/modules/chatbot/errors.js` | ✓ |
| Routes | `backend/src/modules/chatbot/chatbot.routes.js` | status / ask / ingest |
| Baseline Q&A | `backend/eval/baseline.md` | create in M0 |
| Master plan | `CHATBOT_MASTER_PLAN.md` | ✓ |

---

## How it works

```mermaid
flowchart LR
  env[process.env] --> zod[config.js Zod]
  zod --> boot[env.js]
  boot --> routes[chatbot.routes.js]
  routes --> rag[rag.js]
```

Milestones **M0 → M14** extend this spine without replacing it.

| ID | One line |
|----|----------|
| M0 | Config + baseline |
| M1 | pgvector + VectorStore interface |
| M2 | Multi-entity incremental ingest |
| M3 | Hybrid + RRF + rerank |
| M4 | Structured grounded answers |
| M5 | ChatSession + window memory |
| M6 | SSE streaming |
| M7 | LangGraph + tools |
| M8 | Rate limit, cache, status |
| M9 | ChatWidget + admin |
| M10 | golden.jsonl + eval script |
| M11 | Tuning grid |
| M12 | FT labs (honest) |
| M13 | Tests + red team |
| M14 | ChatLog + deploy runbook |
| A0–A6 | Appointments: DB → availability → chat HITL → admin ([15-appointments.md](./15-appointments.md)) |

**Glossary stub:** terms accumulate in [`GLOSSARY.md`](./GLOSSARY.md). After each milestone, add any new term you used.

---

## Try it

```bash
cd backend && pnpm test
curl -s http://localhost:4000/api/chatbot/status | jq .
```

Record 10 questions and answers in `backend/eval/baseline.md` using `POST /api/chatbot/ask`.

---

## Break it

- Set `CHATBOT_TOP_K=0` or invalid enum in env → server should **fail at boot** (Zod).
- Remove `GROQ_API_KEY` → `/ask` returns **503** (not a crash).

---

## Check yourself

1. What is the kickoff gate rule between M0 and M1?
2. Where must Groq API keys live?
3. What three artifacts close every milestone?
4. Why is local MiniLM used instead of Groq for embeddings?
5. What file is the canonical agent/human plan?

---

## Further reading

- [`learn/README.md`](./README.md) — study loop
- [`learn/SCENARIOS.md`](./SCENARIOS.md) — scenario 0
- Master plan §6 pacing table