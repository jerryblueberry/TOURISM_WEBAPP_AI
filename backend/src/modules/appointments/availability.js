import { prisma } from '../../lib/prisma.js';
import {
  buildSlotsForDay,
  eachDateStr,
  formatKtmSlotParts,
  isValidEmail,
  isValidPhone,
  ktmWallToUtc,
  normalizePhone,
  utcToKtmLabel,
} from './slots.js';

const ACTIVE = ['REQUESTED', 'CONFIRMED'];

function assertContact({ name, email, phone }) {
  if (!name || String(name).trim().length < 2) {
    const err = new Error('Please share your full name (at least 2 characters).');
    err.code = 'VALIDATION';
    throw err;
  }
  if (!isValidEmail(email)) {
    const err = new Error('Please share a valid email address (e.g. name@example.com).');
    err.code = 'VALIDATION';
    throw err;
  }
  if (!isValidPhone(phone)) {
    const err = new Error(
      'Please share a valid Nepali phone number (10-digit mobile starting with 98/97/96, e.g. 9861816233 or +977 9861816233, or Nepali landline like 01-4123456).'
    );
    err.code = 'VALIDATION';
    throw err;
  }
}

async function loadTakenStarts(from, to) {
  const now = new Date();
  const [booked, holds] = await Promise.all([
    prisma.appointment.findMany({
      where: {
        status: { in: ACTIVE },
        startsAt: { gte: from, lt: to },
      },
      select: { startsAt: true },
    }),
    prisma.appointmentHold.findMany({
      where: {
        expiresAt: { gt: now },
        startsAt: { gte: from, lt: to },
      },
      select: { startsAt: true },
    }),
  ]);

  const taken = new Set();
  for (const row of booked) taken.add(row.startsAt.toISOString());
  for (const row of holds) taken.add(row.startsAt.toISOString());
  return taken;
}

export async function listAvailableSlots({ from, to, limit = 20 } = {}) {
  if (!from || !to) {
    const err = new Error('from and to date strings (YYYY-MM-DD) are required');
    err.code = 'VALIDATION';
    throw err;
  }

  const rules = await prisma.appointmentSlotRule.findMany({ where: { active: true } });
  const rangeStart = ktmWallToUtc(from, 0, 0);
  const rangeEnd = ktmWallToUtc(to, 23, 59);
  const taken = await loadTakenStarts(rangeStart, new Date(rangeEnd.getTime() + 60 * 1000));

  const now = new Date();
  const slots = [];
  for (const day of eachDateStr(from, to)) {
    for (const s of buildSlotsForDay(day, rules, taken)) {
      if (s.startsAt <= now) continue;
      const parts = formatKtmSlotParts(s.startsAt);
      slots.push({
        startsAt: s.startsAt.toISOString(),
        endsAt: s.endsAt.toISOString(),
        label: s.label,
        dateStr: parts.dateStr,
        time24: parts.time24,
        time12: parts.time12,
        dateLabel: parts.dateLabel,
        capacity: s.capacity,
      });
      if (slots.length >= limit) return slots;
    }
  }
  return slots;
}

export async function isSlotOpen(startsAt) {
  const start = startsAt instanceof Date ? startsAt : new Date(startsAt);
  if (Number.isNaN(start.getTime()) || start <= new Date()) return false;

  const dayLabel = utcToKtmLabel(start).slice(0, 10);
  const rules = await prisma.appointmentSlotRule.findMany({ where: { active: true } });
  const daySlots = buildSlotsForDay(dayLabel, rules, new Set());
  const match = daySlots.find((s) => s.startsAt.getTime() === start.getTime());
  if (!match) return false;

  const taken = await loadTakenStarts(start, new Date(start.getTime() + 1000));
  return !taken.has(start.toISOString());
}

/**
 * Book appointment + inquiry in one transaction.
 * @param {{ name, email, phone, startsAt, endsAt?, source?, chatSessionId?, notes?, message? }} input
 */
export async function bookAppointment(input) {
  assertContact(input);
  const startsAt = input.startsAt instanceof Date ? input.startsAt : new Date(input.startsAt);
  if (Number.isNaN(startsAt.getTime())) {
    const err = new Error('Invalid appointment start time.');
    err.code = 'VALIDATION';
    throw err;
  }
  if (startsAt <= new Date()) {
    const err = new Error('That time is in the past. Please pick a future slot.');
    err.code = 'VALIDATION';
    throw err;
  }

  const open = await isSlotOpen(startsAt);
  if (!open) {
    const err = new Error('That slot is no longer available. Please pick another time.');
    err.code = 'SLOT_TAKEN';
    throw err;
  }

  const rules = await prisma.appointmentSlotRule.findMany({ where: { active: true } });
  const dayLabel = utcToKtmLabel(startsAt).slice(0, 10);
  const match = buildSlotsForDay(dayLabel, rules, new Set()).find(
    (s) => s.startsAt.getTime() === startsAt.getTime()
  );
  const endsAt = input.endsAt
    ? new Date(input.endsAt)
    : match?.endsAt || new Date(startsAt.getTime() + 30 * 60 * 1000);

  const email = String(input.email).trim().toLowerCase();
  const phone = normalizePhone(input.phone);
  const name = String(input.name).trim();

  const overlap = await prisma.appointment.findFirst({
    where: {
      email,
      status: { in: ACTIVE },
      startsAt,
    },
  });
  if (overlap) {
    const err = new Error('You already have a booking for that time.');
    err.code = 'DUPLICATE';
    throw err;
  }

  return prisma.$transaction(async (tx) => {
    const stillFree = await tx.appointment.count({
      where: { startsAt, status: { in: ACTIVE } },
    });
    if (stillFree > 0) {
      const err = new Error('That slot was just taken. Please pick another time.');
      err.code = 'SLOT_TAKEN';
      throw err;
    }

    const inquiry = await tx.inquiry.create({
      data: {
        name,
        email,
        phone,
        message:
          input.message ||
          `Office appointment requested for ${utcToKtmLabel(startsAt)} (Asia/Kathmandu).`,
        landingPath: input.source === 'ADMIN' ? '/admin/appointments' : '/chatbot',
        consentAt: new Date(),
      },
    });

    const appointment = await tx.appointment.create({
      data: {
        name,
        email,
        phone,
        startsAt,
        endsAt,
        status: 'REQUESTED',
        source: input.source || 'CHAT',
        inquiryId: inquiry.id,
        chatSessionId: input.chatSessionId || null,
        notes: input.notes || null,
      },
    });

    await tx.appointmentHold.deleteMany({
      where: { startsAt, OR: [{ email }, { expiresAt: { lt: new Date() } }] },
    });

    return { appointment, inquiry };
  });
}

export async function updateAppointmentStatus(id, status, { notes } = {}) {
  const allowed = ['REQUESTED', 'CONFIRMED', 'CANCELLED', 'COMPLETED', 'NO_SHOW'];
  if (!allowed.includes(status)) {
    const err = new Error(`Invalid status: ${status}`);
    err.code = 'VALIDATION';
    throw err;
  }
  return prisma.appointment.update({
    where: { id },
    data: {
      status,
      ...(notes != null ? { notes } : {}),
    },
  });
}

export async function listAppointments({ from, to, status, sort = 'newest' } = {}) {
  const where = {};
  if (from || to) {
    where.startsAt = {};
    if (from) where.startsAt.gte = new Date(from);
    if (to) where.startsAt.lte = new Date(to);
  }
  if (status) where.status = status;

  const orderBy =
    sort === 'starts_asc'
      ? [{ startsAt: 'asc' }, { createdAt: 'desc' }]
      : sort === 'starts_desc'
        ? [{ startsAt: 'desc' }, { createdAt: 'desc' }]
        : sort === 'oldest'
          ? [{ createdAt: 'asc' }]
          : [{ createdAt: 'desc' }, { startsAt: 'desc' }];

  return prisma.appointment.findMany({
    where,
    orderBy,
    take: 400,
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      startsAt: true,
      endsAt: true,
      status: true,
      source: true,
      notes: true,
      createdAt: true,
    },
  });
}

/** Upcoming active appointments for a traveler email (chat manage flow). */
export async function listUpcomingByEmail(email, { limit = 5 } = {}) {
  if (!isValidEmail(email)) {
    const err = new Error('Please share a valid email address.');
    err.code = 'VALIDATION';
    throw err;
  }
  const normalized = String(email).trim().toLowerCase();
  const rows = await prisma.appointment.findMany({
    where: {
      email: normalized,
      status: { in: ACTIVE },
      startsAt: { gt: new Date() },
    },
    orderBy: { startsAt: 'asc' },
    take: Math.min(Math.max(Number(limit) || 5, 1), 10),
  });
  return rows.map((r) => {
    const parts = formatKtmSlotParts(r.startsAt);
    return {
      id: r.id,
      name: r.name,
      email: r.email,
      phone: r.phone,
      startsAt: r.startsAt.toISOString(),
      endsAt: r.endsAt.toISOString(),
      status: r.status,
      label: utcToKtmLabel(r.startsAt),
      dateStr: parts.dateStr,
      time24: parts.time24,
      time12: parts.time12,
      dateLabel: parts.dateLabel,
    };
  });
}

async function findOwnedUpcoming(id, email) {
  if (!id || !isValidEmail(email)) {
    const err = new Error('Appointment id and a valid email are required.');
    err.code = 'VALIDATION';
    throw err;
  }
  const normalized = String(email).trim().toLowerCase();
  const row = await prisma.appointment.findFirst({
    where: {
      id,
      email: normalized,
      status: { in: ACTIVE },
      startsAt: { gt: new Date() },
    },
  });
  if (!row) {
    const err = new Error('No matching upcoming appointment for that email.');
    err.code = 'NOT_FOUND';
    throw err;
  }
  return row;
}

/** Cancel an upcoming appointment after email ownership check. */
export async function cancelAppointmentByEmail({ id, email, notes } = {}) {
  const row = await findOwnedUpcoming(id, email);
  return prisma.appointment.update({
    where: { id: row.id },
    data: {
      status: 'CANCELLED',
      notes: [row.notes, notes || 'Cancelled via chat']
        .filter(Boolean)
        .join('\n')
        .slice(0, 4000),
    },
  });
}

/**
 * Move an upcoming appointment to a new slot (same row).
 * Excludes the current appointment when checking if the new slot is free.
 */
export async function rescheduleAppointmentByEmail({ id, email, startsAt, notes } = {}) {
  const row = await findOwnedUpcoming(id, email);
  const newStart = startsAt instanceof Date ? startsAt : new Date(startsAt);
  if (Number.isNaN(newStart.getTime())) {
    const err = new Error('Invalid appointment start time.');
    err.code = 'VALIDATION';
    throw err;
  }
  if (newStart <= new Date()) {
    const err = new Error('That time is in the past. Please pick a future slot.');
    err.code = 'VALIDATION';
    throw err;
  }

  if (newStart.getTime() === row.startsAt.getTime()) {
    const err = new Error('That is already your current time. Please pick a different slot.');
    err.code = 'VALIDATION';
    throw err;
  }

  const rules = await prisma.appointmentSlotRule.findMany({ where: { active: true } });
  const dayLabel = utcToKtmLabel(newStart).slice(0, 10);
  const match = buildSlotsForDay(dayLabel, rules, new Set()).find(
    (s) => s.startsAt.getTime() === newStart.getTime()
  );
  if (!match) {
    const err = new Error('That time is not a valid office slot.');
    err.code = 'VALIDATION';
    throw err;
  }

  const newEnd = match.endsAt;

  return prisma.$transaction(async (tx) => {
    const conflict = await tx.appointment.count({
      where: {
        startsAt: newStart,
        status: { in: ACTIVE },
        id: { not: row.id },
      },
    });
    if (conflict > 0) {
      const err = new Error('That slot is no longer available. Please pick another time.');
      err.code = 'SLOT_TAKEN';
      throw err;
    }

    const hold = await tx.appointmentHold.count({
      where: {
        startsAt: newStart,
        expiresAt: { gt: new Date() },
      },
    });
    if (hold > 0) {
      const err = new Error('That slot is temporarily held. Please pick another time.');
      err.code = 'SLOT_TAKEN';
      throw err;
    }

    return tx.appointment.update({
      where: { id: row.id },
      data: {
        startsAt: newStart,
        endsAt: newEnd,
        status: row.status === 'CONFIRMED' ? 'CONFIRMED' : 'REQUESTED',
        notes: [row.notes, notes || `Rescheduled via chat to ${utcToKtmLabel(newStart)}`]
          .filter(Boolean)
          .join('\n')
          .slice(0, 4000),
      },
    });
  });
}
