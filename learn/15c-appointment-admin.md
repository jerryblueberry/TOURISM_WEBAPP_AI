# A5–A6 — Admin appointments dashboard

**Milestone:** A5 (admin UI + API) · A6 (hardening)  
**Pair with:** [`docs/APPOINTMENT_SYSTEM_PLAN.md`](../docs/APPOINTMENT_SYSTEM_PLAN.md)

---

## What & why

When chat writes an `Appointment`, staff must **see it, validate it, and manage the day**. Admin is the source of truth for overrides (block a hour, mark no-show, add a walk-in).

---

## Where in the code (target)

| Piece | Path |
|-------|------|
| Admin pages | `frontend/src/app/admin/appointments/page.js` |
| Settings | `frontend/src/app/admin/appointments/settings/page.js` |
| Nav link | admin shell / sidebar |
| API | `backend/src/modules/appointments/appointments.routes.js` |
| Auth | existing admin cookie / CSRF |
| Optional | badge on dashboard home — today’s count |

---

## How it works

### List / calendar

- Default view: **this week** in Asia/Kathmandu.  
- Filters: status, email search, source (`CHAT` vs `ADMIN`).  
- Row actions: Confirm · Cancel · Complete · No-show · Open linked Inquiry.

### Validation UX

| Case | Admin sees |
|------|------------|
| Slot conflict | create/edit form blocks save with clear error |
| Missing phone | warning badge (chat should have required it; allow admin override) |
| Past REQUESTED | highlight “needs action” |

### Settings

- Edit weekly `AppointmentSlotRule` rows  
- Slot length + capacity  
- Toggle days closed  
- (Later) holiday dates table  

### Live updates (v1)

Poll list every 15–30s while page open. SSE/websocket later if needed.

### A6 hardening

- Admin rate limits already via session auth  
- Audit: append to `Appointment.notes` or `Inquiry.notes` on status change  
- Eval scenario: “book via chat → appears in admin within poll interval”  
- Feature flag off → admin page shows “Appointments disabled”

---

## Try it

```bash
# after A3 booking exists
open http://localhost:3000/admin/appointments

curl -s -X PATCH http://localhost:4000/api/appointments/APPT_ID \
  -H 'Content-Type: application/json' \
  -H 'Cookie: admin_token=…' \
  -H 'x-csrf-token: …' \
  -d '{"status":"CONFIRMED"}'
```

Manual create from admin (walk-in): form → `POST /api/appointments` → same availability checks.

---

## Break it

- Confirm an appointment whose slot was taken by another → API 409.  
- Cancel then re-book same slot from chat → should succeed.  
- Non-admin cookie → 401/403.

---

## Check yourself

1. Why re-run availability on admin create, not only on chat?  
2. What status means “traveler never came”?  
3. How should Saturday closure be configured?  
4. Why link out to Inquiry from the appointment row?  
5. What is good enough for “live” in v1 without websockets?

---

## Further reading

- [15-appointments.md](./15-appointments.md)  
- [09-frontend-integration.md](./09-frontend-integration.md)  
- [08-production-hardening.md](./08-production-hardening.md)  
