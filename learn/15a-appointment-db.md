# A1–A2 — Appointment DB, migration, availability

**Milestone:** A1 (schema) · A2 (availability service)  
**Pair with:** [`docs/APPOINTMENT_SYSTEM_PLAN.md`](../docs/APPOINTMENT_SYSTEM_PLAN.md)

---

## What & why

Slots must be **real rows and rules**, not chat guesses. Migration adds tables; a small service lists open hours and books inside a **transaction** so two travelers cannot take the same slot.

---

## Where in the code (target)

| Piece | Path |
|-------|------|
| Schema | `backend/prisma/schema.prisma` |
| Migration | `backend/prisma/migrations/*_appointments/` |
| Seed hours | `backend/prisma/seed.js` or `scripts/seed-appointment-hours.js` |
| Service | `backend/src/modules/appointments/availability.js` |
| Routes | `backend/src/modules/appointments/appointments.routes.js` |
| Tests | `backend/src/modules/appointments/*.test.js` |

---

## How it works

### Tables

```text
AppointmentSlotRule
  weekday        0–6 (Sun–Sat) or 1–7 — pick one and document it
  startTime      "10:00"
  endTime        "17:00"
  slotMinutes    30
  capacity       1
  timezone       "Asia/Kathmandu"
  active         true

Appointment
  name, email, phone
  startsAt, endsAt     DateTime (store UTC, display KTM)
  status               REQUESTED | CONFIRMED | CANCELLED | COMPLETED | NO_SHOW
  source               CHAT | ADMIN | WEB_FORM
  inquiryId?
  chatSessionId?
  notes

AppointmentHold (optional A2+)
  slotStartsAt, email, expiresAt
```

### Cleaner rules

1. Generate candidate slots from rules for a date range.  
2. Subtract already `REQUESTED` / `CONFIRMED` appointments (and unexpired holds).  
3. `bookAppointment`: `BEGIN` → lock/check count → insert Appointment + Inquiry → `COMMIT`.  
4. Reject past slots and closed weekdays (e.g. Saturday if rule says so).

### Migration steps

```bash
# after schema edit
cd backend
npx prisma migrate dev --name appointments
npx prisma generate
node scripts/seed-appointment-hours.js   # or include in db:seed
```

Default seed example: Sun–Fri 10:00–17:00, 30‑minute slots, capacity 1, Asia/Kathmandu.

---

## Try it

```bash
npx pnpm@9 db:push   # or migrate
# seed rules, then:
node -e "/* call listAvailableSlots for next 7 days */"
```

Unit tests: empty day returns N slots; after one booking, that start disappears; overlapping email blocked.

---

## Break it

- Two parallel `bookAppointment` calls for same `startsAt` → only one succeeds.  
- Rule `active=false` → no slots that day.  
- Wrong timezone string → slots appear “off” by hours (catch in tests).

---

## Check yourself

1. Why store `startsAt` in UTC but generate with `Asia/Kathmandu`?  
2. What is capacity > 1 useful for?  
3. Why create `Inquiry` in the same transaction?  
4. Hold vs confirmed — when do you need holds?  
5. How do holidays get represented (v1 vs later)?

---

## Further reading

- [15-appointments.md](./15-appointments.md)  
- Prisma migrate docs · existing `Inquiry` / `Booking` models  
