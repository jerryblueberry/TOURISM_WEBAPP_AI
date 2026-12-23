# Appointment Cancel / Reschedule Implementation Plan

> **For agentic workers:** Implement task-by-task. Steps use checkbox syntax.

**Goal:** Let chat travelers cancel or reschedule upcoming appointments by email with HITL confirm.

**Architecture:** Extend `availability.js` with list/cancel/reschedule-by-email; expose tools; branch `appointmentFlow.js` into book vs manage modes; detect manage keywords in graph + widget chip.

**Tech Stack:** Express, Prisma, existing chatbot agent tools, Vitest.

## Global Constraints

- Email ownership required for any mutation
- HITL `yes` before cancel/reschedule
- Only future REQUESTED/CONFIRMED
- Reschedule updates the same Appointment row (do not cancel+recreate)

---

### Task 1: Availability service

**Files:** `backend/src/modules/appointments/availability.js`, new/updated unit tests if present

- [x] `listUpcomingByEmail(email, { limit })`
- [x] `cancelAppointmentByEmail({ id, email })`
- [x] `rescheduleAppointmentByEmail({ id, email, startsAt })` — ignore current row when checking slot free
- [x] Run `npx pnpm@9 --filter @tourism/backend test`

### Task 2: Tools + flow

**Files:** `tools.js`, `appointmentFlow.js`, `appointmentFlow.test.js`, `graph.js`

- [x] Tools: `listMyAppointments`, `cancelAppointment`, `rescheduleAppointment`
- [x] `looksLikeManageAppointment`, manage stages in draft
- [x] Wire graph fast-path for manage + ongoing manage draft
- [x] Tests for intent helpers + pick-by-number

### Task 3: Widget + learn

**Files:** `ChatWidget.js`, `learn/15b-appointment-chat.md`

- [x] Chip: “Cancel or reschedule appointment”
- [x] Doc section for manage flow
