# M11 — Tuning (grid search & defaults)

**Milestone:** M11 — Tuning lab

---

## What & why

Defaults in `config.js` are starting points, not truths. M11 **grid-searches** chunk size, overlap, k, rerank, hybrid on/off, temperature, model size, context headers — and **records winners** in [`labs/11-tuning-results.md`](./labs/11-tuning-results.md).

---

## Where in the code

| Knob | Env / config key |
|------|------------------|
| Chunk | `CHATBOT_CHUNK_SIZE`, `CHATBOT_CHUNK_OVERLAP` |
| Retrieval k | `CHATBOT_TOP_K` |
| Rerank | `CHATBOT_RERANK` |
| Threshold | `CHATBOT_SIMILARITY_THRESHOLD` |
| LLM | `GROQ_MODEL`, `GROQ_FALLBACK_MODEL` |
| Ingest | context header in `ingest/chunker.js` |

Workflow: change → `pnpm chatbot:ingest` → `pnpm chatbot:eval --tag=...` → fill table.

---

## How it works

```
dimensions: [chunk 500|700|900] × [k 3|5|8] × [hybrid on|off] × [rerank on|off]
  → run eval
  → pick Pareto-optimal (quality vs latency)
  → update .env.example comments + master plan note
```

---

## Try it

Run one axis at a time (avoid combinatorial explosion on free Groq tier).

Document in `learn/labs/11-tuning-results.md`.

---

## Break it

- Tune k without re-ingest after chunk change → confounded results.
- Use 70B model for all grid points → blow RPM limits; subsample golden set for exploratory runs.

---

## Check yourself

1. Which knob affects ingest vs query only?
2. Why tag eval runs?
3. Name two metrics to trade off against latency.
4. When would you **disable** rerank in production?
5. Where are chosen defaults documented?

---

## Further reading

- [`learn/labs/11-tuning-results.md`](./labs/11-tuning-results.md)
- [`learn/12-fine-tuning.md`](./12-fine-tuning.md)