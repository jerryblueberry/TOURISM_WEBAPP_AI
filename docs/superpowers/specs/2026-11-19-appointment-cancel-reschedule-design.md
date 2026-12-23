# Chat cancel / reschedule appointments

**Status:** Approved for implementation  
**Date:** 2026-11-19

## Goal

Travelers can cancel or reschedule upcoming office appointments through the AI chatbot, identified by email, with HITL confirmation — including when they have multiple bookings.

## Flow

1. Detect manage intent (cancel / reschedule / change appointment).
2. Collect **email** (reuse from draft/history if present).
3. List upcoming `REQUESTED` / `CONFIRMED` rows for that email (soonest first, max 5).
4. If 0 → explain + offer book. If 1 → auto-select. If many → numbered pick.
5. Ask **cancel** or **reschedule** (skip if intent already clear).
6. **Cancel:** show summary → reply **yes** → `CANCELLED` (slot frees).
7. **Reschedule:** offer open slots → pick → reply **yes** → move same row to new time (atomic; email ownership checked).

## Rules

- Match by normalized email only (never name alone).
- Only future active appointments.
- Never mutate without `confirmed: true` / affirmative **yes**.
- Reschedule keeps contact fields; updates `startsAt`/`endsAt`; notes append “Rescheduled via chat”.
- Admin list already shows status; no admin UI change required for v1.

## Non-goals

- OTP / magic-link verification
- Cancel-all-at-once
- Past / COMPLETED / NO_SHOW edits
