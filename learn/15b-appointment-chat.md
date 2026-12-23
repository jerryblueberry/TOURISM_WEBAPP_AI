# A3–A4 — Chat, RAG, and appointment agent

**Milestone:** A3 (tools + widget) · A4 (ingest + voice)  
**Pair with:** [`docs/APPOINTMENT_SYSTEM_PLAN.md`](../docs/APPOINTMENT_SYSTEM_PLAN.md) · [07-agents-and-tools.md](./07-agents-and-tools.md)

---

## What & why

The bot must be **smart enough** to notice booking intent, collect **name / email / phone** politely, show **real slots**, and only write the DB after **HITL confirm**. RAG explains policy; tools own the calendar.

---

## Where in the code (target)

| Piece | Path |
|-------|------|
| Tools | `backend/src/modules/chatbot/agent/tools.js` |
| Graph / router | `backend/src/modules/chatbot/agent/graph.js` |
| Voice | `backend/src/modules/chatbot/generation/voice.js` |
| Session memory | `backend/src/modules/chatbot/memory/` |
| Ingest company hours | `backend/src/modules/chatbot/ingest/loaders.js` |
| Widget chips | `frontend/src/components/chat/ChatWidget.js` |
| Mode | `CHATBOT_MODE=agent` · `APPOINTMENTS_ENABLED=true` |

---

## How it works

### 1) Intent

User says e.g. “I want to visit your office” / “book a call” / “appointment”.

- Agent router (or light classifier) sets `intent=appointment`.  
- Trek questions stay on normal RAG path.

### 2) Collect contact (cleaner UX)

Prefer **one gentle step at a time** (or 3 chips after they dump everything):

1. “May I have your **full name**?”  
2. “Best **email** for the confirmation?”  
3. “**WhatsApp / phone** (with country code if possible)?”  

Validate before moving on. Store draft on `ChatSession` metadata (not in KnowledgeChunk).

### 3) Slots

```text
listAvailableSlots({ from, to, limit: 5 })
  → DB availability service
  → bot shows bullets: "Thu 20 Nov · 14:00–14:30"
```

User picks one → bot shows summary → **“Reply yes to confirm”** (HITL).

### 4) Book

```text
bookAppointment({ name, email, phone, startsAt, confirmed: true })
  → re-check slot
  → Inquiry + Appointment row
  → polite confirmation + office address from RAG context if useful
```

### 5) Cancel / reschedule (same email)

User says e.g. “cancel my appointment” / “reschedule my visit”, or taps **Cancel or reschedule** in the widget.

```text
email → listUpcomingByEmail
  → if many: pick 1 / 2 / …
  → cancel | reschedule
  → HITL yes
  → cancelAppointment  OR  rescheduleAppointment (same row, new slot)
```

Ownership is **email only**. Only future `REQUESTED` / `CONFIRMED`. Slot frees on cancel; reschedule moves the row.

### 6) RAG’s job (A4)

Ingest a short company doc:

- Office hours  
- How appointments work  
- What to bring / trek consult purpose  

So “Are you open Saturday?” is answered from vectors — but **free times** still come from `listAvailableSlots`.

### Voice rules

- Polite, short, one question at a time when collecting fields.  
- Never say “you’re booked” until the tool returns `created: true`.  
- If slot taken: apologize once, offer next 3 openings.

---

## Try it

```bash
npx pnpm@9 chatbot:ingest

# agent mode
curl -s -X POST http://localhost:4000/api/chatbot/ask \
  -H 'Content-Type: application/json' \
  -d '{"message":"I would like an appointment to plan a trek","sessionId":"…"}'
# then follow prompts: name → email → phone → pick slot → yes
```

Widget: starter chip **“Book an office visit”** runs the same flow.

---

## Break it

- User says “book me for yesterday” → reject.  
- Injection in name field → stored sanitized / length-capped; no tool escape.  
- `confirmed: false` → no DB row (same HITL pattern as `createInquiry`).

---

## Check yourself

1. What must never be answered from RAG alone?  
2. Why HITL after the user already picked a slot?  
3. Where is draft name/email kept before booking?  
4. How does this differ from WhatsApp deep-link only?  
5. What happens if `CHATBOT_MODE=rag` (no agent)?

---

## Further reading

- [15a-appointment-db.md](./15a-appointment-db.md)  
- [15c-appointment-admin.md](./15c-appointment-admin.md)  
- [04-generation.md](./04-generation.md) · [05-memory-and-state.md](./05-memory-and-state.md)  
