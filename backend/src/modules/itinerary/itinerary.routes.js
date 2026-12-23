import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { AppError, asyncHandler } from '../../lib/errors.js';
import { requireAuth } from '../../middleware/auth.js';
import { saveItinerary, saveSchema } from './itinerary.service.js';

const daySchema = z.object({
  dayNumber: z.coerce.number().int().min(1),
  title: z.string().min(1).max(200),
  description: z.string().max(10000).nullish(),
  altitude: z.coerce.number().int().nullish(),
  distanceKm: z.coerce.number().nullish(),
  accommodation: z.string().max(200).nullish(),
  meals: z.string().max(200).nullish(),
});

const router = Router({ mergeParams: true });

async function assertTrek(trekId) {
  const trek = await prisma.trek.findFirst({ where: { id: trekId } });
  if (!trek) throw new AppError('Trek not found', 404);
  return trek;
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const trekId = req.params.trekId;
    await assertTrek(trekId);
    const items = await prisma.itineraryDay.findMany({
      where: { trekId },
      orderBy: { dayNumber: 'asc' },
    });
    res.json({ success: true, items });
  })
);

// Replace the whole itinerary (days in order, French text, route map images) in one transaction
router.put(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = saveSchema.safeParse(req.body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const where = issue.path[0] === 'days' && typeof issue.path[1] === 'number' ? `Day ${issue.path[1] + 1}: ` : '';
      throw new AppError(`${where}${issue.message}`, 400);
    }
    const items = await prisma.$transaction((tx) => saveItinerary(tx, req.params.trekId, parsed.data), { timeout: 30_000 });
    res.json({ success: true, items });
  })
);

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const trekId = req.params.trekId;
    await assertTrek(trekId);
    const body = daySchema.parse(req.body);
    const item = await prisma.itineraryDay.create({
      data: { ...body, trekId },
    });
    res.status(201).json({ success: true, item });
  })
);

router.patch(
  '/:dayId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const trekId = req.params.trekId;
    await assertTrek(trekId);
    const existing = await prisma.itineraryDay.findFirst({
      where: { id: req.params.dayId, trekId },
    });
    if (!existing) throw new AppError('Not found', 404);
    const body = daySchema.partial().parse(req.body);
    const item = await prisma.itineraryDay.update({ where: { id: existing.id }, data: body });
    res.json({ success: true, item });
  })
);

router.delete(
  '/:dayId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const trekId = req.params.trekId;
    const existing = await prisma.itineraryDay.findFirst({
      where: { id: req.params.dayId, trekId },
    });
    if (!existing) throw new AppError('Not found', 404);
    await prisma.itineraryDay.delete({ where: { id: existing.id } });
    res.json({ success: true });
  })
);

export default router;