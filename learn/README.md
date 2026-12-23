# Yatra Himalaya Chatbot — Learning curriculum

Hands-on guides for the production RAG + agent stack in this monorepo. Each file maps to a **milestone (M0–M14)** in [`CHATBOT_MASTER_PLAN.md`](../CHATBOT_MASTER_PLAN.md).

## Map

| Guide | Milestone | Topic |
|-------|-----------|--------|
| [00-roadmap.md](./00-roadmap.md) | M0 | Milestone map, study loop, glossary stub |
| [01-concepts.md](./01-concepts.md) | M1 | Embeddings, pgvector, 384-d vectors |
| [02-ingestion.md](./02-ingestion.md) | M2 | Loaders, chunking, contentHash |
| [03-retrieval.md](./03-retrieval.md) | M3 | Hybrid search, RRF, rerank |
| [04-generation.md](./04-generation.md) | M4 | Grounding, citations, guardrails |
| [05-memory-and-state.md](./05-memory-and-state.md) | M5 | Sessions, window, summarization |
| [06-streaming.md](./06-streaming.md) | M6 | SSE events, abort, heartbeat |
| [07-agents-and-tools.md](./07-agents-and-tools.md) | M7 | LangGraph, tools, HITL |
| [08-production-hardening.md](./08-production-hardening.md) | M8 | Rate limits, cache, errors |
| [09-frontend-integration.md](./09-frontend-integration.md) | M9 | ChatWidget, admin playground |
| [10-evaluation.md](./10-evaluation.md) | M10 | Golden set, metrics, CI |
| [11-tuning.md](./11-tuning.md) | M11 | Grid search, defaults |
| [12-fine-tuning.md](./12-fine-tuning.md) | M12 | RAG vs FT, embedding lab |
| [13-testing-and-safety.md](./13-testing-and-safety.md) | M13 | Tests, injection corpus |
| [14-ops-and-observability.md](./14-ops-and-observability.md) | M14 | ChatLog, deploy, tracing |
| [15-appointments.md](./15-appointments.md) | A0–A6 | Appointment system overview |
| [15a-appointment-db.md](./15a-appointment-db.md) | A1–A2 | Schema, migration, availability |
| [15b-appointment-chat.md](./15b-appointment-chat.md) | A3–A4 | Chat, RAG, agent, HITL book |
| [15c-appointment-admin.md](./15c-appointment-admin.md) | A5–A6 | Admin dashboard + rules |
| [04-runbook.md](./04-runbook.md) | — | Copy-paste ops commands |
| [GLOSSARY.md](./GLOSSARY.md) | — | One-line definitions |
| [SCENARIOS.md](./SCENARIOS.md) | — | End-to-end stories |
| [INTERVIEW.md](./INTERVIEW.md) | — | Questions + fill-in answers |

**Appointments master plan:** [`docs/APPOINTMENT_SYSTEM_PLAN.md`](../docs/APPOINTMENT_SYSTEM_PLAN.md)

### Labs

| Lab | File |
|-----|------|
| Cosine similarity | [labs/01-cosine.js](./labs/01-cosine.js) |
| Retrieval playground | [labs/03-retrieval-playground.md](./labs/03-retrieval-playground.md) |
| Tuning results table | [labs/11-tuning-results.md](./labs/11-tuning-results.md) |
| LoRA (conceptual) | [labs/12-llm-lora.md](./labs/12-llm-lora.md) |
| Embedding fine-tune | [labs/12-embedding-finetune/README.md](./labs/12-embedding-finetune/README.md) |

## Reading order

**If you are new to RAG:** `00-roadmap` → `01-concepts` → `02-ingestion` → `03-retrieval` → `04-generation` → runbook.

**If you are implementing milestones:** read the guide **before** coding that milestone; update the guide with **real line refs** when you ship.

**If you are ops-only:** `04-runbook.md` + [`docs/CHATBOT_RAG.md`](../docs/CHATBOT_RAG.md).

**If you are building appointments:** `15-appointments` → `15a` → `15b` → `15c` + [`docs/APPOINTMENT_SYSTEM_PLAN.md`](../docs/APPOINTMENT_SYSTEM_PLAN.md).

## Study loop

1. **Read** — one guide section at a time (template below).
2. **Run** — commands from *Try it* with backend running (`pnpm dev`).
3. **Break** — follow *Break it* (misconfigure env, empty index, bad slug).
4. **Fix** — trace through the files in *Where in the code*.
5. **Check yourself** — answer the five questions without peeking.
6. **Log** — add notes to [`INTERVIEW.md`](./INTERVIEW.md) after each milestone.

## Guide template

Every `learn/NN-*.md` uses:

1. **What & why**
2. **Where in the code** (paths under `backend/src/modules/chatbot/`)
3. **How it works** (diagram or numbered flow)
4. **Try it**
5. **Break it**
6. **Check yourself** (5 questions)
7. **Further reading**

## Code home

Primary module: `backend/src/modules/chatbot/`

- Today (M0+): flat files `config.js`, `embeddings.js`, `llm.js`, `rag.js`, `ingest.js`, `vectorstore.js`, `chatbot.routes.js`, `errors.js`
- Target (M1+): `stores/`, `ingest/`, `retrieval/`, `generation/`, `agent/`, `memory/`, `guardrails.js` — see master plan §2