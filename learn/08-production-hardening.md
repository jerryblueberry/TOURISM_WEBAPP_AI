# M8 — Production hardening

**Milestone:** M8 — API hardening

---

## What & why

Public chat endpoints get scraped and bursted. Hardening adds **rate limits**, **caching**, **consistent errors**, **request IDs**, and a rich **`/status`** for admin and deploy smoke tests.

---

## Where in the code

| Piece | Path |
|-------|------|
| Rate limit config | `config.js` → `CHATBOT_RATE_LIMIT_PER_MIN`, `CHATBOT_CACHE_TTL_SEC` |
| Routes | `chatbot.routes.js` |
| Error taxonomy | `errors.js` → `ChatbotError`, `ChatbotErrorCode` |
| CSRF allowlist | `backend/src/middleware/csrf.js` → `/api/chatbot/ask` |
| Config validation | `config.js` |
| Target | LRU answer cache middleware, pino child logger with request id |

---

## How it works

```
Request → rate limit (IP + session) → zod body → handler
       → on success optional cache set (question hash)
       → structured errors { code, message } with HTTP status
```

**503 `LLM_UNAVAILABLE`:** missing or invalid Groq key — distinct from 500.

**429 `RATE_LIMITED`:** burst protection for free tier.

---

## Try it

```bash
curl -s http://localhost:4000/api/chatbot/status | jq .
# after limits: for i in $(seq 1 35); do curl -s -o /dev/null -w "%{http_code}\n" \
  -X POST localhost:4000/api/chatbot/ask -H 'content-type: application/json' \
  -d '{"message":"hi"}'; done
```

---

## Break it

- Unset `GROQ_API_KEY` → structured unavailable response.
- Oversized body (> limit) → `BAD_REQUEST`.

---

## Check yourself

1. Default requests per minute per IP?
2. List four `ChatbotErrorCode` values.
3. Why cache answers at all if content changes?
4. Where is CSRF enforced vs exempted?
5. What should `/status` report besides `groqConfigured`?

---

## Further reading

- [`learn/04-runbook.md`](./04-runbook.md)
- express-rate-limit docs