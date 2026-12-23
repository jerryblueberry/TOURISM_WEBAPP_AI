# Interview prep — fill after each milestone

Use this as a **portfolio + oral exam** sheet. Replace `(fill after Mx)` with your own numbers, file paths, and tradeoffs from this repo.

---

## Elevator pitch

**Q:** What did you build?  
**A:** (fill after M9) Single-company Himalayan trek assistant: RAG on Postgres/pgvector, Groq generation, optional LangGraph agent, eval harness, Next.js widget.

---

## Architecture

**Q:** Why RAG instead of fine-tuning Groq?  
**A:** (fill after M0) Groq has no embeddings/FT; facts change (prices, departures); RAG grounds on CMS content.

**Q:** Draw the request path.  
**A:** (fill after M4) routes → guardrails → retriever → generation → response; cite `chatbot.routes.js`, `retrieval/retriever.js`, `generation/answer.js`.

---

## Embeddings & vectors

**Q:** Why 384 dimensions?  
**A:** (fill after M1) `Xenova/all-MiniLM-L6-v2` output size; SQL `vector(384)` must match.

**Q:** pgvector vs in-memory JSON?  
**A:** (fill after M1) Multi-instance, hybrid FTS, durable index; `memoryStore` for tests only.

---

## Retrieval

**Q:** When does hybrid help?  
**A:** (fill after M3) Exact codes/altitudes/proper nouns — cite playground row from `labs/03-retrieval-playground.md`.

**Q:** What is RRF?  
**A:** (fill after M3)

---

## Generation & safety

**Q:** How do you reduce hallucinated prices?  
**A:** (fill after M4) CONTEXT-only prompt, structured `usedSources`, guardrails, eval faithfulness.

**Q:** Example injection you block?  
**A:** (fill after M13) Quote from `test/fixtures/injection.txt`.

---

## Agents

**Q:** Why HITL on createInquiry?  
**A:** (fill after M7) Prevents unsolicited PII writes; user confirms intent.

---

## Production

**Q:** Rate limits and cache strategy?  
**A:** (fill after M8) `CHATBOT_RATE_LIMIT_PER_MIN`, `CHATBOT_CACHE_TTL_SEC`, IP + session.

**Q:** Deploy smoke steps?  
**A:** (fill after M14) From `04-runbook.md` / DEPLOY.md.

---

## Metrics (real numbers)

| Metric | Value | Run tag |
|--------|-------|---------|
| Golden set size | (fill after M10) | |
| Hit@5 | (fill after M10) | |
| Faithfulness avg | (fill after M10) | |
| p95 latency ms | (fill after M14) | |
| Best chunk size (M11) | (fill after M11) | |

---

## Behavioral / system design

**Q:** Trek page sends `trekSlug` — what breaks if omitted?  
**A:** (fill after M9)

**Q:** How do you handle empty index?  
**A:** (fill after M6) `INDEX_EMPTY` / honest “don’t know”.

**Q:** RAG vs embedding fine-tune decision from M12?  
**A:** (fill after M12)

---

## Questions to ask interviewers

1. How do you evaluate RAG in production without golden labels?
2. When do you route to tools vs single-shot RAG?
3. How is PII handled in chat logs?

---

## Checklist before interview

- [ ] `INTERVIEW.md` metrics table filled from real `eval/runs/`
- [ ] Can demo widget + one admin playground query
- [ ] Can explain one failure you fixed (retrieval vs prompt)