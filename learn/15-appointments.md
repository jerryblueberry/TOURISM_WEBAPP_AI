# A0–A6 — Appointment system (overview)

**Milestone track:** Appointments (after chatbot M0–M14)  
**Pair with:** [`docs/APPOINTMENT_SYSTEM_PLAN.md`](../docs/APPOINTMENT_SYSTEM_PLAN.md)

---

## What & why

Travelers already ask the bot about treks and office location. Next they want a **time on the calendar**: name, email, phone → pick a day/hour → save to DB → admin manages it.

We keep **one brain**: RAG answers “when are you open?”; **tools + DB** own real free slots. Never let the LLM invent availability.

---

## Where in the code (target)

| Piece | Path |
|-------|------|
| Master plan | `docs/APPOINTMENT_SYSTEM_PLAN.md` |
| DB / migration | `learn/15a-appointment-db.md` |
| Chat + RAG + agent | `learn/15b-appointment-chat.md` |
| Admin dashboard | `learn/15c-appointment-admin.md` |
| Existing inquiry tool | `backend/src/modules/chatbot/agent/tools.js` → `createInquiry` |
| Existing Inquiry model | `backend/prisma/schema.prisma` → `Inquiry` |

---

## How it works

```mermaid
flowchart TD
  U[User in ChatWidget] --> I{Intent}
  I -->|trek question| RAG[Existing RAG /ask]
  I -->|book visit| A[Appointment agent]
  A --> C[Collect name email phone]
  C --> S[listAvailableSlots from DB]
  S --> H[HITL confirm]
  H --> B[bookAppointment transaction]
  B --> DB[(Appointment + Inquiry)]
  DB --> Admin[/admin/appointments]
```

### Milestone strip

| ID | One line |
|----|----------|
| A0 | Spec + feature flag |
| A1 | Prisma + migrate + seed hours |
| A2 | Availability service + tests |
| A3 | Agent tools + chat chips + HITL |
| A4 | Ingest booking FAQ into vectors |
| A5 | Admin list + rules UI |
| A6 | Evals + hardening |

---

## Try it (after A3+)

```bash
# feature on
# APPOINTMENTS_ENABLED=true in backend/.env

curl -s -X POST http://localhost:4000/api/chatbot/ask \
  -H 'Content-Type: application/json' \
  -d '{"message":"I want to book an office appointment tomorrow afternoon"}' | jq .

curl -s 'http://localhost:4000/api/appointments?from=2026-11-19&to=2026-11-26' \
  -H 'Cookie: admin_token=…' | jq .
```

---

## Break it

- Book the same slot twice from two sessions → second must fail cleanly.  
- Skip phone → bot must ask again, not call `bookAppointment`.  
- Turn off `APPOINTMENTS_ENABLED` → bot falls back to inquiry / WhatsApp only.

---

## Check yourself

1. Why must slot availability come from DB tools, not RAG text?  
2. What does HITL protect on `bookAppointment`?  
3. Why link `Appointment` to `Inquiry`?  
4. Difference between `createInquiry` and `bookAppointment`?  
5. What timezone should slot math use for Kathmandu office?

---

## Further reading

- [15a — DB & migration](./15a-appointment-db.md)  
- [15b — Chat, RAG, agent](./15b-appointment-chat.md)  
- [15c — Admin](./15c-appointment-admin.md)  
- [07-agents-and-tools.md](./07-agents-and-tools.md)  
- [GLOSSARY.md](./GLOSSARY.md)  
