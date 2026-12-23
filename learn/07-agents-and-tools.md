# M7 — Agents & tools (LangGraph)

**Milestone:** M7 — LangGraph agent

---

## What & why

Some questions need **actions**, not paragraphs: compare treks, check departures, open an inquiry. An **agent** decides when to **retrieve**, call a **tool**, or **answer**. **HITL** (human-in-the-loop) confirms destructive writes like `createInquiry`.

---

## Where in the code

| Piece | Path |
|-------|------|
| Mode switch | `config.js` → `CHATBOT_MODE` = `rag` | `agent` |
| Target graph | `backend/src/modules/chatbot/agent/graph.js` |
| Tools | `backend/src/modules/chatbot/agent/tools.js` |
| Fast path RAG | `backend/src/modules/chatbot/rag.js` |
| Checkpointer | `@langchain/langgraph-checkpoint-postgres` |
| Prisma services | existing trek/departure/inquiry modules |

**Tools (planned):** `searchKnowledge`, `getTrekDetails`, `compareTreks`, `listDepartures`, `createInquiry` (interrupt → confirm).

---

## How it works

```mermaid
stateDiagram-v2
  [*] --> classify
  classify --> retrieve: factual
  classify --> tools: needs data/action
  tools --> generate
  retrieve --> generate
  generate --> guard
  guard --> [*]
```

`CHATBOT_MODE=rag` bypasses graph for latency-sensitive default.

---

## Try it

```bash
# after M7
CHATBOT_MODE=agent curl -s -X POST localhost:4000/api/chatbot/ask \
  -H 'content-type: application/json' \
  -d '{"message":"Compare Everest Classic and Annapurna Circuit difficulty and duration"}'
```

Booking intent should pause for confirmation before `createInquiry`.

---

## Break it

- `CHATBOT_MODE=agent` without indexed knowledge → tools may still run but answers lack context.
- Reject HITL confirmation → no inquiry row in DB.

---

## Check yourself

1. When is RAG mode preferred over agent mode?
2. Which tool uses the Departure model?
3. What is HITL protecting?
4. Where is graph state checkpointed?
5. Name two tools that read vs write.

---

## Further reading

- LangGraph docs — interrupts
- Master plan M7 DoD