# Yatra Himalaya AI Chatbot — Master Plan

Production RAG + agents + evals for a single-company trek site.  
**Stack:** Next.js · Express · Postgres/Prisma · Groq (LLM) · LangChain/LangGraph · local Xenova embeddings.

**There are no deferred “later” phases** — every concept is built or practiced in this repo via milestones **M0 → M14**. Each milestone ships working code, a `learn/` guide, and a verification checklist.

**Learning path:** [`learn/README.md`](learn/README.md) · **Ops cheat sheet:** [`docs/CHATBOT_RAG.md`](docs/CHATBOT_RAG.md)

---

## 0. Rules for the agent

1. Work **one milestone at a time** (M0 → M14). Finish code, tests, `learn/NN-*.md`, and checklist before the next. Do not skip or merge milestones.
2. Reuse [`backend/src/modules/chatbot/`](backend/src/modules/chatbot/). Refactor behind interfaces; do not rewrite for sport.
3. **Never** print, commit, or log secrets. `.env.example` files keep empty values only.
4. Every milestone ends with: (a) `pnpm test` green, (b) short `learn/` doc with real paths, (c) commit `feat(chatbot): Mxx <title>` **only when the user asks to commit**.
5. Prefer modules &lt; ~200 lines, named exports, **zod** at every boundary.
6. If plan conflicts with repo reality, **follow the repo**, note the difference in `learn/`, continue. Ask only if destructive.
7. Model IDs from env only: `GROQ_MODEL`, `GROQ_FALLBACK_MODEL` — never hardcode in logic.
8. **Kickoff gate:** Start with **M0 only**. Stop and report checklist. Do not start M1 until the user replies `go M1` (then `go M2`, …).

---

## 1. Honest constraints

| Topic | Reality | Decision |
|-------|---------|----------|
| Groq embeddings | No embeddings API | Local `@xenova/transformers`; default `Xenova/all-MiniLM-L6-v2` (**384-d**) |
| Groq fine-tuning | Not available | M12: eval-driven tuning + embedding FT lab + LoRA conceptual; **production stays Groq + RAG** |
| Free tier limits | RPM/TPM | Retry/backoff, fallback model, rate limits, answer cache, short prompts |
| Vector DB | `MemoryVectorStore` + `docs.json` does not scale multi-instance | **Postgres + pgvector**; `memoryStore` = test double behind `VectorStore` interface |
| Key leak | Key pasted in chat | Rotate; store only in `backend/.env` |
| Jobs | pg-boss exists | Admin ingest enqueues via `enqueue()` — do not block HTTP |
| Departures | Prisma `Departure` model | `listDepartures` tool in M7 |

---

## 2. Target architecture

```mermaid
flowchart TB
  subgraph ingest [Ingestion]
    Loaders[Loaders trek country region tour FAQ days settings]
    Norm[Normalize chunk context header]
    Embed[Local MiniLM ONNX 384]
    Upsert[Incremental upsert by contentHash]
    Loaders --> Norm --> Embed --> Upsert
  end

  subgraph store [Postgres]
    KC[KnowledgeChunk vector + tsvector]
    Chat[ChatSession Message Feedback Log]
  end

  subgraph api [Express /api/chatbot]
    Routes[zod rate-limit CSRF]
    Guard[Input output guardrails]
    Agent[LangGraph router RAG or tools]
    Retriever[Hybrid vector FTS RRF rerank]
    LLM[ChatGroq + fallback]
    Mem[Conversation memory]
    Routes --> Guard --> Agent
    Agent --> Retriever
    Agent --> LLM
    Agent --> Mem
  end

  Upsert --> KC
  Retriever --> KC
  Mem --> Chat

  Widget[Next.js ChatWidget SSE]
  Admin[Admin Chatbot panel]
  Widget --> Routes
  Admin --> Routes
  Eval[eval golden set + judge] --> Retriever
  Eval --> LLM
```

### Module layout (target)

```
backend/src/modules/chatbot/
  config.js
  embeddings.js
  llm.js
  rag.js                    # thin orchestrator → retrieval + generation
  chatbot.routes.js
  errors.js
  guardrails.js
  stores/
    interface.js
    pgvectorStore.js
    memoryStore.js
  ingest/
    index.js
    loaders.js
    chunker.js
  retrieval/
    retriever.js
    rrf.js
    rerank.js
  generation/
    answer.js
    prompts.js
    schemas.js
  agent/
    graph.js
    tools.js
  memory/
    sessionStore.js
    summarizer.js
```

### Tech choices

| Concern | Choice |
|---------|--------|
| LLM | `@langchain/groq` ChatGroq; primary + fallback from env |
| Embeddings | `@xenova/transformers` local 384-d; batch + warm-up |
| Vector | Postgres pgvector HNSW; Prisma `Unsupported("vector(384)")` + `$queryRaw` |
| Keyword | `tsvector` + GIN; RRF fusion |
| Rerank | Cross-encoder `Xenova/ms-marco-MiniLM-L-6-v2`, env-toggled |
| Orchestration | LCEL for RAG; LangGraph for agent + Postgres checkpointer |
| Frontend | Next.js `fetch` + `ReadableStream` for SSE; no browser AI packages |

### Reuse vs replace

| Existing | Fate |
|----------|------|
| `embeddings.js`, `llm.js`, `rag.js`, `ingest.js`, `vectorstore.js`, routes | Keep; split as milestones require |
| `data/vectorstore/docs.json` | Production removed after M1; tests use `memoryStore` |
| `docs/CHATBOT_RAG.md` | Short ops pointer → this file + `learn/` |

---

## 3. Milestones (ship in order)

| ID | Title | Done when (summary) | Learn guide |
|----|-------|---------------------|-------------|
| **M0** | Security, env, baseline | Zod config boots; baseline Q&A in `eval/baseline.md` | `learn/00-roadmap.md` |
| **M1** | pgvector schema | `KnowledgeChunk`; VectorStore interface | `learn/01-concepts.md` |
| **M2** | Ingestion pipeline | Incremental contentHash upsert; all entity loaders | `learn/02-ingestion.md` |
| **M3** | Hybrid retrieval | Vector + FTS + RRF + rerank + filters | `learn/03-retrieval.md` |
| **M4** | Grounded generation | Structured output, citations, guardrails | `learn/04-generation.md` |
| **M5** | Memory & state | ChatSession window + summarization | `learn/05-memory-and-state.md` |
| **M6** | Streaming SSE | `/ask/stream` + stable JSON `/ask` | `learn/06-streaming.md` |
| **M7** | LangGraph agent | Tools + HITL `createInquiry` | `learn/07-agents-and-tools.md` |
| **M8** | API hardening | Rate limit, cache, rich status | `learn/08-production-hardening.md` |
| **M9** | Frontend + admin | ChatWidget + admin playground | `learn/09-frontend-integration.md` |
| **M10** | Evaluation | `golden.jsonl` ≥40; `chatbot:eval` | `learn/10-evaluation.md` |
| **M11** | Tuning lab | Grid search → documented defaults | `learn/11-tuning.md` |
| **M12** | Fine-tuning track | Embedding FT + LoRA labs (honest scope) | `learn/12-fine-tuning.md` |
| **M13** | Testing & safety | Unit/integration/red-team | `learn/13-testing-and-safety.md` |
| **M14** | Ops & observability | ChatLog, deploy runbook | `learn/14-ops-and-observability.md` |

See [`learn/00-roadmap.md`](learn/00-roadmap.md) for per-milestone checklists and [`learn/SCENARIOS.md`](learn/SCENARIOS.md) for walkthrough stories.

---

## 4. `learn/` curriculum

```
learn/
  README.md
  00-roadmap.md … 14-ops-and-observability.md
  04-runbook.md
  GLOSSARY.md
  SCENARIOS.md
  INTERVIEW.md
  labs/
```

**Guide template:** What & why → Where in the code → How it works → Try it → Break it → Check yourself → Further reading.

---

## 5. Definition of done (whole project)

- [ ] Key rotated; env validated at boot (`config.js`)
- [ ] pgvector live; `docs.json` only in tests
- [ ] Incremental ingest (all entity types)
- [ ] Hybrid + optional rerank + filters + rewrite
- [ ] Grounded structured cited answers; refusal; injection tests
- [ ] Sessions + memory; SSE; stable JSON contract
- [ ] LangGraph agent with tools + confirmed write
- [ ] Rate limit, cache, fallback, status
- [ ] ChatWidget + Admin panel
- [ ] Eval harness + CI thresholds; tuning documented
- [ ] Embedding FT lab compared (kept only if better)
- [ ] Docker, DEPLOY, runbook
- [ ] All guides + glossary + scenarios + interview from real code

---

## 6. Pacing (suggested)

| Week | Milestones | Goal |
|------|------------|------|
| 1 | M0–M2 | Embeddings + chunks in SQL |
| 2 | M3–M4 | Debug retrieval before prompts |
| 3 | M5–M7 | Streaming + agents |
| 4 | M8–M9 | Production API + UI |
| 5 | M10–M11 | Evals + tuning |
| 6 | M12–M14 | FT labs, tests, ops, interview |

**Study loop:** read guide → run → break → fix → Check yourself.

---

## 7. Scripts

```bash
pnpm chatbot:ingest
pnpm chatbot:ingest --full
pnpm chatbot:eval
pnpm chatbot:eval --tag=chunk700
pnpm test
curl -N -X POST localhost:4000/api/chatbot/ask/stream \
  -H 'content-type: application/json' \
  -d '{"message":"How hard is Everest Classic?","trekSlug":"everest-classic-trek"}'
```

(Use a real trek slug from your DB.)

---

## 8. Kickoff prompt

```
Read CHATBOT_MASTER_PLAN.md fully. Follow section 0 rules strictly.
Start with M0 only. Inspect backend/src/modules/chatbot/* first and summarize
what exists vs the plan in 10 lines, then implement M0, write learn/00-roadmap.md,
run tests, and stop and report with the verification checklist for M0.
Do not start M1 until I reply "go M1".
```