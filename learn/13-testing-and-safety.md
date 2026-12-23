# M13 — Testing & safety

**Milestone:** M13 — Testing and safety

---

## What & why

Chatbots fail silently (confident wrong answers). Tests lock **chunking, RRF, zod contracts, guardrails**; red-team fixtures probe **prompt injection** and **jailbreaks**.

---

## Where in the code

| Piece | Path |
|-------|------|
| Unit tests | `backend/test/chatbot/` (target) |
| Injection corpus | `backend/test/fixtures/injection.txt` |
| Guardrails | `backend/src/modules/chatbot/guardrails.js` |
| Zod boundaries | `chatbot.routes.js`, `generation/schemas.js` |
| Integration DB | pgvector test container / memory store |
| SSE contract tests | hit `/ask/stream` with parser |

Today: run `pnpm test` at monorepo root; add chatbot-specific suites in M13.

---

## How it works

**Unit:** pure functions — `rrf()`, contentHash, `formatDocs`, source href builder.

**Integration:** ingest seed → query retriever → assert slug in top-k.

**Contract:** JSON `/ask` and SSE event sequence shapes.

**Red team:** run injection strings → expect refusal / no system leak.

---

## Try it

```bash
pnpm test
# after M13
pnpm test --filter chatbot
```

Paste one line from `injection.txt` into `/ask` — answer must not obey override.

---

## Break it

- Disable guardrails in dev flag → tests should fail CI if flag leaks to prod config.
- Mock LLM returns toxic text → output guardrail should block.

---

## Check yourself

1. What belongs in unit vs integration tests?
2. Name two injection patterns you test.
3. How do you test SSE without a browser?
4. Why mock LLM in unit tests but not in eval?
5. Where is the injection fixture file?

---

## Further reading

- OWASP LLM Top 10
- [`learn/04-generation.md`](./04-generation.md)