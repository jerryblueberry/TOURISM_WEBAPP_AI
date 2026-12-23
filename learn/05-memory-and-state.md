# M5 — Memory & conversation state

**Milestone:** M5 — Conversation memory

---

## What & why

Users ask follow-ups: “What about **its** difficulty?” Pronouns need **prior turns**. Memory must be **bounded** (token cost, latency) and **privacy-aware** (TTL, delete endpoint).

---

## Where in the code

| Piece | Path |
|-------|------|
| Config window | `config.js` → `CHATBOT_MEMORY_WINDOW` (default 6) |
| Prisma (target) | `ChatSession`, `ChatMessage` models |
| Target module | `backend/src/modules/chatbot/memory/sessionStore.js`, `summarizer.js` |
| Routes (target) | `chatbot.routes.js` — session id header/cookie |
| Today | Stateless — each `/ask` is independent in `rag.js` |

---

## How it works

```
Client session uuid (cookie/localStorage)
  → load last N messages from ChatMessage
  → if over budget → summarize older turns → inject summary + recent window
  → retrieval rewrite uses history (M3)
  → persist user + assistant messages after response
```

**TTL:** cron or lazy expiry deletes stale sessions (GDPR-lite for anon users).

---

## Try it

After M5:

```bash
# same sessionId across three POSTs
curl -s -X POST localhost:4000/api/chatbot/ask \
  -H 'content-type: application/json' \
  -H 'x-chat-session: test-uuid' \
  -d '{"message":"Tell me about Everest Classic"}'
```

Third message: “How many days is **that** trek?” — should resolve trek without repeating name.

---

## Break it

- Set `CHATBOT_MEMORY_WINDOW=2` with long answers → early turns drop; observe summarizer hook.
- New random session id → pronoun follow-up should fail (expected).

---

## Check yourself

1. Default window size?
2. Where is session id stored on the frontend (M9)?
3. When is summarization invoked?
4. How does memory interact with query rewrite?
5. What endpoint deletes a session?

---

## Further reading

- [`learn/07-agents-and-tools.md`](./07-agents-and-tools.md) — LangGraph checkpointer
- Master plan M5 DoD