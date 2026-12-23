import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, AppError } from '../../lib/errors.js';
import { requireAuth } from '../../middleware/auth.js';
import { env } from '../../config/env.js';
import {
  checkAvailability,
  createRentalRequest,
  getPublicGear,
  listPublicGear,
  listRentals,
  updateRentalStatus,
} from './availability.js';
import { createGear, gearSummary, listAdminGear, removeGear, updateGear } from './gear.admin.js';
import { prisma } from '../../lib/prisma.js';

const router = Router();

function ensureEnabled() {
  if (!env.rentalsEnabled) {
    throw new AppError('Gear rental is disabled', 503, 'RENTALS_DISABLED');
  }
}

function mapErr(err) {
  if (err.code === 'VALIDATION') throw new AppError(err.message, 400, err.code);
  if (err.code === 'UNAVAILABLE') throw new AppError(err.message, 409, err.code);
  throw err;
}

router.get(
  '/gear',
  asyncHandler(async (req, res) => {
    ensureEnabled();
    const items = await listPublicGear({
      category: req.query.category,
      q: req.query.q,
    });
    res.json({ success: true, items, data: items });
  })
);

router.get(
  '/gear/:slug',
  asyncHandler(async (req, res) => {
    ensureEnabled();
    const item = await getPublicGear(req.params.slug);
    if (!item) throw new AppError('Gear not found', 404);
    res.json({ success: true, item, data: item });
  })
);

router.post(
  '/availability',
  asyncHandler(async (req, res) => {
    ensureEnabled();
    const body = z
      .object({
        pickupDate: z.string(),
        returnDate: z.string(),
        items: z.array(
          z.object({
            gearId: z.string().optional(),
            slug: z.string().optional(),
            qty: z.number().int().min(1).max(20).optional(),
            size: z.string().optional(),
          })
        ),
      })
      .parse(req.body);
    try {
      const result = await checkAvailability(body);
      res.json({ success: true, ...result });
    } catch (err) {
      mapErr(err);
    }
  })
);

router.post(
  '/requests',
  asyncHandler(async (req, res) => {
    ensureEnabled();
    const body = z
      .object({
        name: z.string().min(2),
        email: z.string().email(),
        phone: z.string().min(8),
        pickupDate: z.string(),
        returnDate: z.string(),
        notes: z.string().max(2000).optional(),
        chatSessionId: z.string().optional(),
        source: z.enum(['CHAT', 'ADMIN', 'WEB_FORM']).optional(),
        items: z
          .array(
            z.object({
              gearId: z.string().optional(),
              slug: z.string().optional(),
              qty: z.number().int().min(1).max(20).optional(),
              size: z.string().max(20).optional(),
            })
          )
          .min(1),
      })
      .parse(req.body);
    try {
      const result = await createRentalRequest({ ...body, source: body.source || 'WEB_FORM' });
      res.status(201).json({
        success: true,
        rental: result.rental,
        inquiryId: result.inquiry.id,
        estimatedTotal: result.check.estimatedTotal,
        days: result.check.days,
      });
    } catch (err) {
      mapErr(err);
    }
  })
);

// Paginated, filtered list: ?q= &category= &status= &visible= &stock=low|out &sort= &dir= &page= &limit=
router.get(
  '/admin/gear',
  requireAuth,
  asyncHandler(async (req, res) => {
    ensureEnabled();
    const result = await listAdminGear(req.query);
    res.json({ success: true, ...result, data: result.items });
  })
);

router.get(
  '/admin/gear/summary',
  requireAuth,
  asyncHandler(async (_req, res) => {
    ensureEnabled();
    res.json({ success: true, data: await gearSummary() });
  })
);

router.get(
  '/admin/gear/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    ensureEnabled();
    const item = await prisma.gearItem.findUnique({ where: { id: req.params.id } });
    if (!item) throw new AppError('Gear item not found', 404);
    res.json({ success: true, item, data: item });
  })
);

router.post(
  '/admin/gear',
  requireAuth,
  asyncHandler(async (req, res) => {
    ensureEnabled();
    const item = await createGear(req.body);
    res.status(201).json({ success: true, item, data: item });
  })
);

router.patch(
  '/admin/gear/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    ensureEnabled();
    const item = await updateGear(req.params.id, req.body);
    res.json({ success: true, item, data: item });
  })
);

router.delete(
  '/admin/gear/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    ensureEnabled();
    const result = await removeGear(req.params.id);
    res.json({ success: true, ...result });
  })
);

router.get(
  '/admin/requests',
  requireAuth,
  asyncHandler(async (req, res) => {
    ensureEnabled();
    const rows = await listRentals({ status: req.query.status });
    res.json({ success: true, data: rows, items: rows });
  })
);

router.patch(
  '/admin/requests/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    ensureEnabled();
    try {
      const row = await updateRentalStatus(req.params.id, req.body?.status, { notes: req.body?.notes });
      res.json({ success: true, data: row });
    } catch (err) {
      mapErr(err);
    }
  })
);

export default router;
