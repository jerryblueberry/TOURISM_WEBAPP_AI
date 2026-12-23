# M9 — Frontend integration (ChatWidget + admin)

**Milestone:** M9 — ChatWidget + admin panel

---

## What & why

Travelers need a **floating assistant** on public pages; staff need **rebuild, playground, feedback** in admin. Frontend talks only to **your API** — no Groq keys in the browser, no `@xenova` in Next.js.

---

## Where in the code

| Piece | Path |
|-------|------|
| API base | `frontend/` env → backend `http://localhost:4000/api` |
| Target widget | `frontend/src/components/chat/ChatWidget.jsx` (or app route) |
| SSE consumer | `fetch` + `ReadableStream` parser for `/ask/stream` |
| Trek context | pass `trekSlug` from `[country]/[region]/[trek]` pages |
| Session | `localStorage` uuid → header `x-chat-session` |
| Admin panel | `frontend/src/app/admin/chatbot/` |
| Feedback | `POST` → `ChatFeedback` (M5 schema) |

Design: use site **CSS variables** from `CompanySettings`; avoid generic “AI purple glow” patterns.

---

## How it works

```
ChatWidget mount → load session id
User send → POST /ask/stream (or /ask)
  → render tokens incrementally
  → show source chips (title + link)
  → thumbs → feedback endpoint
Admin playground → same API with debug flag (M3)
```

**a11y:** focus trap in mobile sheet, `aria-live` for new assistant text.

---

## Try it

1. Start `pnpm dev` (frontend :3000, backend :4000).
2. After M9: open home → open widget → ask about a seeded trek.
3. On trek page, confirm filter sends correct `trekSlug`.

---

## Break it

- CORS misconfig → browser blocks API (fix backend CORS allowlist).
- Double nav chrome in admin — layout should use single admin shell.

---

## Check yourself

1. Where is the Groq API key used — frontend or backend?
2. How is session id persisted?
3. What prop scopes retrieval on trek pages?
4. Name three admin panel tabs.
5. How are low-rated answers surfaced?

---

## Further reading

- [`learn/06-streaming.md`](./06-streaming.md)
- [`learn/10-evaluation.md`](./10-evaluation.md) — quality metrics