# Appointment system — clean plan

Book a **consultation / office visit** via chat (name + email + phone), with **slot validation**, automatic **DB write**, and an **admin dashboard**. Extends the existing chatbot agent + `Inquiry` model — does not invent a second CRM.

**Learn path:** [learn/15-appointments.md](../learn/15-appointments.md) → [15a](../learn/15a-appointment-db.md) → [15b](../learn/15b-appointment-chat.md) → [15c](../learn/15c-appointment-admin.md)

---

## Goal

Traveler in ChatWidget:

1. Expresses booking / visit intent  
2. Bot collects **name, email, phone** (and preferred day if known)  
3. Bot offers **open slots** (day + hour) from DB rules  
4. Traveler confirms → row saved → admin sees it live  
5. Double-booking blocked; admin can reschedule / cancel / complete  

---

## Approach (chosen)

**Extend current stack** (recommended):

| Layer | Reuse |
|-------|--------|
| Chat | `CHATBOT_MODE=agent` + new tools (HITL like `createInquiry`) |
| RAG | Ingest office hours / booking rules into `KnowledgeChunk` |
| DB | New `Appointment` + `AppointmentSlotRule` · link to `Inquiry` |
| Admin | New `/admin/appointments` next to existing chatbot / inquiries |

**Not chosen:** separate booking microservice, or calendar SaaS in v1 (add Google Calendar sync later as optional tool).

---

## Data model (Prisma)

```text
AppointmentSlotRule     # weekly template: weekday + start/end + slotMinutes + capacity
AppointmentHold         # optional short lock while user confirms (2–5 min TTL)
Appointment             # confirmed booking
  → inquiryId?          # always create/link Inquiry for CRM continuity
  → name, email, phone
  → startsAt, endsAt
  → status: REQUESTED | CONFIRMED | CANCELLED | COMPLETED | NO_SHOW
  → source: CHAT | ADMIN | WEB_FORM
  → chatSessionId?
  → notes
```

**Uniqueness:** partial unique on `(startsAt)` where status ∈ {REQUESTED, CONFIRMED} **or** capacity-aware count ≤ rule.capacity.

**Migration order:** `prisma migrate` → seed default Kathmandu office hours → ingest booking FAQ into pgvector.

---

## Chat + RAG flow (step by step)

```text
User message
    ↓
Intent detect (LLM classify OR keyword+agent router)
    ├─ trek Q&A     → existing RAG ask path
    └─ appointment  → agent appointment graph
            ↓
    Slot: missing name / email / phone?
            ↓ collect politely (one field at a time or short form chips)
            ↓
    Preferred day/time? → parse → listAvailableSlots(from, to)
            ↓
    Show 3–5 open slots (day + hour, local Asia/Kathmandu)
            ↓
    User picks slot → HITL confirm summary
            ↓
    bookAppointment tool
      - re-check availability (race-safe)
      - create Inquiry + Appointment in one transaction
      - return confirmation + WhatsApp/office tip
            ↓
    Admin dashboard updates (list query / optional SSE later)
```

### Agent tools (new)

| Tool | Side effect | HITL |
|------|-------------|------|
| `detectAppointmentIntent` | no | no |
| `collectContact` | session state only | no |
| `listAvailableSlots` | no | no |
| `bookAppointment` | DB write | **yes** |
| `cancelAppointment` | DB write | **yes** |

Existing `createInquiry` remains for “message the team” without a time slot.

### RAG role

- Answers “what are your office hours?” from ingested company docs  
- Does **not** invent free slots — availability always from DB tools  
- Guardrail: never confirm a booking without `bookAppointment` success  

---

## Validation rules

1. Name ≥ 2 chars · email RFC-ish · phone E.164 or Nepal local (+977…)  
2. Slot must fall inside an active `AppointmentSlotRule`  
3. Slot not in the past (timezone `Asia/Kathmandu`)  
4. Capacity: count overlapping CONFIRMED/REQUESTED &lt; capacity  
5. Same email cannot hold 2 overlapping appointments  
6. Re-validate inside the DB transaction before insert  
7. Optional `AppointmentHold` expires after N minutes  

---

## Admin panel

| Screen | Actions |
|--------|---------|
| `/admin/appointments` | calendar/list by day · filter status |
| Detail drawer | confirm / cancel / complete / no-show · edit notes · link Inquiry |
| Settings `/admin/appointments/settings` | weekly rules · holidays · slot length · capacity |
| Chatbot admin | show appointment tool traces in playground |

API (auth admin):

- `GET /api/appointments?from=&to=&status=`  
- `PATCH /api/appointments/:id`  
- `GET/PUT /api/appointments/rules`  
- `POST /api/appointments` (manual create from admin)  

Dashboard chip: **today’s count** + **needs confirmation**.

---

## Milestones (build order)

| ID | Deliverable | Learn |
|----|-------------|--------|
| **A0** | Spec locked · env flags · feature flag `APPOINTMENTS_ENABLED` | 15 |
| **A1** | Prisma models + migration + seed office hours | 15a |
| **A2** | Availability service (list / check / book txn) + unit tests | 15a |
| **A3** | Agent tools + HITL + ChatWidget guided chips | 15b |
| **A4** | Ingest booking FAQ · voice copy for appointments | 15b |
| **A5** | Admin list + settings + validation UX | 15c |
| **A6** | Eval scenarios · rate limits · ops notes | 15 + runbook |

Ship **A1→A2→A3** before polish. Admin-only booking (A5 without chat) is a valid mid checkpoint.

---

## Files to touch (when implementing)

```text
backend/prisma/schema.prisma
backend/prisma/migrations/…_appointments/
backend/src/modules/appointments/          # new: service, routes, availability.js
backend/src/modules/chatbot/agent/tools.js # bookAppointment tools
backend/src/modules/chatbot/agent/graph.js # appointment branch
backend/src/modules/chatbot/generation/voice.js
backend/src/modules/chatbot/ingest/loaders.js  # office hours doc
frontend/src/components/chat/ChatWidget.js     # chips / confirm UI
frontend/src/app/admin/appointments/           # new pages
```

---

## Out of scope (v1)

- Google / Outlook calendar sync  
- Payments  
- Multi-staff calendars  
- SMS reminders (email/WhatsApp link only)  

---

## Success checks

- [ ] Chat can complete name → email → phone → slot → confirm → DB row  
- [ ] Second user cannot take the same slot  
- [ ] Admin sees appointment without refresh workaround (poll OK in v1)  
- [ ] Trek Q&A still works (appointment mode does not break RAG)  
- [ ] Learn guides 15 / 15a / 15b / 15c match shipped code paths  
