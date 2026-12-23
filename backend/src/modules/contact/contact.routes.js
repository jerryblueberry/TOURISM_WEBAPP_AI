import { Router } from 'express';
import { z } from 'zod';
import { contactMessageCreateSchema, contactMessageUpdateSchema, CONTACT_MESSAGE_STATUSES } from '@tourism/shared';
import { asyncHandler } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth } from '../../middleware/auth.js';
import { createRateLimiter } from '../../middleware/rateLimit.js';
import { writeAudit } from '../audit/audit.service.js';
import {
  BULK_ACTIONS,
  bulkUpdateContactMessages,
  createContactMessage,
  getContactMessage,
  listContactMessages,
  openContactMessage,
  unreadContactCount,
  updateContactMessage,
} from './contact.service.js';

const router = Router();

/* ---------- Public ---------- */

// Burst limit (per IP, per process). Hourly/daily limits live in the service (DB-backed).
const publicBurstLimit = createRateLimiter({
  windowMs: 60_000,
  max: 5,
  message: 'Too many requests. Please wait a minute and try again.',
});

router.post(
  '/',
  publicBurstLimit,
  asyncHandler(async (req, res) => {
    const body = contactMessageCreateSchema.parse(req.body);
    const result = await createContactMessage(body, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
      referrer: req.get('referer'),
    });
    // Same response for stored / deduped / honeypot: bots learn nothing
    res.status(201).json({ success: true, id: result.honeypot ? undefined : result.id });
  })
);

/* ---------- Admin ---------- */

router.get(
  '/admin/unread-count',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ success: true, count: await unreadContactCount() });
  })
);

router.get(
  '/admin',
  requireAuth,
  asyncHandler(async (req, res) => {
    const query = z
      .object({
        status: z.enum([...CONTACT_MESSAGE_STATUSES, 'ALL']).optional(),
        q: z.string().max(200).optional(),
        page: z.coerce.number().int().min(1).optional(),
        pageSize: z.coerce.number().int().min(1).max(100).optional(),
      })
      .parse(req.query);
    const data = await listContactMessages(query);
    res.json({ success: true, ...data });
  })
);

// Act on several messages at once (archive, spam, mark read, delete, ...)
router.post(
  '/admin/bulk',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = z
      .object({ action: z.enum(BULK_ACTIONS), ids: z.array(z.string().min(1).max(60)).max(100).optional() })
      .parse(req.body);
    const out = await bulkUpdateContactMessages(body);
    await writeAudit({
      actorType: 'admin',
      actorId: req.admin?.id,
      action: 'contact.bulk',
      meta: { action: body.action, count: out.count },
      requestId: req.requestId,
    });
    res.json({ success: true, ...out });
  })
);

// Opening a message marks it READ
router.get(
  '/admin/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const item = await openContactMessage(req.params.id);
    res.json({ success: true, item });
  })
);

router.patch(
  '/admin/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const patch = contactMessageUpdateSchema.parse(req.body);
    const item = await updateContactMessage(req.params.id, patch, req.admin?.email);
    await writeAudit({
      actorType: 'admin',
      actorId: req.admin?.id,
      action: 'contact.update',
      meta: { id: item.id, status: item.status, noted: Boolean(patch.note) },
      requestId: req.requestId,
    });
    res.json({ success: true, item });
  })
);

router.delete(
  '/admin/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const item = await getContactMessage(req.params.id);
    await prisma.contactMessage.delete({ where: { id: item.id } });
    await writeAudit({
      actorType: 'admin',
      actorId: req.admin?.id,
      action: 'contact.delete',
      meta: { id: item.id },
      requestId: req.requestId,
    });
    res.json({ success: true });
  })
);

export default router;
