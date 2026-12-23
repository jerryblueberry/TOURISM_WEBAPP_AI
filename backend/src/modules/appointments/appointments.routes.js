import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, AppError } from '../../lib/errors.js';
import { requireAuth } from '../../middleware/auth.js';
import { env } from '../../config/env.js';
import {
  bookAppointment,
  listAppointments,
  listAvailableSlots,
  updateAppointmentStatus,
} from './availability.js';
import { prisma } from '../../lib/prisma.js';
import { isValidEmail, isValidNepalPhone } from './slots.js';

const router = Router();

function ensureEnabled() {
  if (!env.appointmentsEnabled) {
    throw new AppError('Appointments are disabled', 503, 'APPOINTMENTS_DISABLED');
  }
}

const bookSchema = z.object({
  name: z.string().min(2),
  email: z.string().refine(isValidEmail, 'Invalid email address'),
  phone: z.string().refine(isValidNepalPhone, 'Invalid Nepali phone number'),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime().optional(),
  notes: z.string().max(2000).optional(),
  chatSessionId: z.string().optional(),
  source: z.enum(['CHAT', 'ADMIN', 'WEB_FORM']).optional(),
});

/** Public: list open slots */
router.get(
  '/slots',
  asyncHandler(async (req, res) => {
    ensureEnabled();
    const from = String(req.query.from || '');
    const to = String(req.query.to || '');
    const limit = Math.min(Number(req.query.limit) || 20, 60);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
      throw new AppError('from and to must be YYYY-MM-DD', 400);
    }
    const slots = await listAvailableSlots({ from, to, limit });
    res.json({ success: true, slots, timezone: 'Asia/Kathmandu' });
  })
);

/** Public: request a booking (chat / site) */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    ensureEnabled();
    const body = bookSchema.parse(req.body);
    try {
      const result = await bookAppointment({
        ...body,
        source: body.source || 'CHAT',
      });
      res.status(201).json({
        success: true,
        appointment: result.appointment,
        inquiryId: result.inquiry.id,
      });
    } catch (err) {
      if (err.code === 'SLOT_TAKEN' || err.code === 'DUPLICATE' || err.code === 'VALIDATION') {
        throw new AppError(err.message, err.code === 'VALIDATION' ? 400 : 409, err.code);
      }
      throw err;
    }
  })
);

/** Admin: list */
router.get(
  '/admin',
  requireAuth,
  asyncHandler(async (req, res) => {
    ensureEnabled();
    const rows = await listAppointments({
      from: req.query.from,
      to: req.query.to,
      status: req.query.status,
      sort: req.query.sort,
    });
    res.json({ success: true, data: rows });
  })
);

/** Admin: patch status */
router.patch(
  '/admin/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    ensureEnabled();
    const status = req.body?.status;
    const notes = req.body?.notes;
    try {
      const row = await updateAppointmentStatus(req.params.id, status, { notes });
      res.json({ success: true, data: row });
    } catch (err) {
      if (err.code === 'VALIDATION') throw new AppError(err.message, 400);
      throw err;
    }
  })
);

/** Admin: slot rules */
router.get(
  '/admin/rules',
  requireAuth,
  asyncHandler(async (req, res) => {
    ensureEnabled();
    const rules = await prisma.appointmentSlotRule.findMany({ orderBy: [{ weekday: 'asc' }, { startTime: 'asc' }] });
    res.json({ success: true, data: rules });
  })
);

router.put(
  '/admin/rules',
  requireAuth,
  asyncHandler(async (req, res) => {
    ensureEnabled();
    const rules = z
      .array(
        z.object({
          id: z.string().optional(),
          weekday: z.number().int().min(0).max(6),
          startTime: z.string(),
          endTime: z.string(),
          slotMinutes: z.number().int().min(15).max(180).default(30),
          capacity: z.number().int().min(1).max(20).default(1),
          active: z.boolean().default(true),
          label: z.string().optional(),
        })
      )
      .parse(req.body?.rules || req.body);

    await prisma.$transaction(async (tx) => {
      await tx.appointmentSlotRule.deleteMany({});
      for (const r of rules) {
        await tx.appointmentSlotRule.create({
          data: {
            weekday: r.weekday,
            startTime: r.startTime,
            endTime: r.endTime,
            slotMinutes: r.slotMinutes,
            capacity: r.capacity,
            active: r.active,
            label: r.label || null,
            timezone: 'Asia/Kathmandu',
          },
        });
      }
    });

    const data = await prisma.appointmentSlotRule.findMany({ orderBy: { weekday: 'asc' } });
    res.json({ success: true, data });
  })
);

export default router;
