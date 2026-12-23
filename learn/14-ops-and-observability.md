# M14 — Ops & observability

**Milestone:** M14 — Observability, deploy

---

## What & why

Production needs **traceable requests**, **index health**, and a **deploy order** (migrate → seed → ingest → smoke). Optional LangSmith/Langfuse tie retrieval and generation spans together.

---

## Where in the code

| Piece | Path |
|-------|------|
| Chat logs (target) | `ChatLog` Prisma model |
| Tracing env | `config.js` → `LANGSMITH_*`, `LANGFUSE_*` |
| Deploy doc | [`DEPLOY.md`](../DEPLOY.md) |
| Runbook | [`learn/04-runbook.md`](./04-runbook.md) |
| Docker pgvector | `docker-compose.yml` / prod compose |
| Model cache volume | Xenova model download persistence |
| Backups note | [`docs/OPS_BACKUPS.md`](../docs/OPS_BACKUPS.md) |

Warm-up: first embed after deploy is slow — healthcheck or startup hook runs dummy embed.

---

## How it works

```
each ask → ChatLog { sessionId, stages, latencyMs, tokenUsage, model, chunkIds }
admin charts → aggregate refusal rate, p95 latency
optional → export traces when LANGSMITH_TRACING=true
```

**Groq free tier:** document RPM behavior under burst + cache hit rate.

---

## Try it

```bash
# smoke from DEPLOY.md
curl -s http://localhost:4000/api/chatbot/status | jq .
curl -s -X POST http://localhost:4000/api/chatbot/ask \
  -H 'content-type: application/json' \
  -d '{"message":"What treks do you offer in Nepal?"}' | jq .success
```

---

## Break it

- Deploy without ingest → `INDEX_EMPTY` errors (M6+ code).
- Fill disk on model cache volume → embedding pipeline fails — monitor volume.

---

## Check yourself

1. Deploy order after schema migration?
2. What is stored in ChatLog vs ChatMessage?
3. When is LangSmith enabled?
4. How to recover vectors after DB restore (re-ingest)?
5. Where is the copy-paste command sheet?

---

## Further reading

- [`learn/04-runbook.md`](./04-runbook.md)
- [`CHATBOT_MASTER_PLAN.md`](../CHATBOT_MASTER_PLAN.md) §5 DoD