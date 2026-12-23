# M6 — Streaming (SSE)

**Milestone:** M6 — Streaming API

---

## What & why

Waiting 3–8s for a full JSON body feels broken in a chat UI. **Server-Sent Events (SSE)** stream tokens as Groq generates them. Keep **non-streaming** `POST /ask` for simple clients and tests.

---

## Where in the code

| Piece | Path |
|-------|------|
| Today JSON ask | `backend/src/modules/chatbot/chatbot.routes.js` → `POST /ask` |
| Orchestration | `backend/src/modules/chatbot/rag.js` (target: stream from `generation/answer.js`) |
| LLM stream | `backend/src/modules/chatbot/llm.js` — `.stream()` on ChatGroq |
| Error codes | `backend/src/modules/chatbot/errors.js` |
| Reverse proxy | `X-Accel-Buffering: no` in route headers (Caddy/Nginx) |

---

## How it works

**Event types:** `meta` → `token`* → `sources` → `done` | `error`

```
Client POST /ask/stream
  → set SSE headers
  → retrieve chunks (same as /ask)
  → llm.stream()
  → for each chunk write event: token
  → on end: sources + done
```

**Abort:** client closes connection → cancel upstream stream (save Groq tokens).

**Heartbeat:** comment lines every N seconds through idle periods on slow retrieval.

---

## Try it

```bash
curl -N -X POST http://localhost:4000/api/chatbot/ask/stream \
  -H 'content-type: application/json' \
  -d '{"message":"Everest Classic difficulty"}'
```

(Available after M6 implementation.)

---

## Break it

- Kill backend mid-stream → client should see `error` or connection drop; no hung UI.
- Missing `GROQ_API_KEY` → `error` event with `LLM_UNAVAILABLE`.

---

## Check yourself

1. Why keep JSON `/ask` alongside stream?
2. Name four SSE event types.
3. What header disables proxy buffering?
4. When are `sources` sent — before or after tokens?
5. How does abort protect token budget?

---

## Further reading

- [`learn/09-frontend-integration.md`](./09-frontend-integration.md)
- MDN: Server-sent events