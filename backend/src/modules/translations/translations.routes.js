import { Router } from 'express';
import { trekTranslationUpsertSchema, SUPPORTED_LOCALES } from '@tourism/shared';
import { requireAuth } from '../../middleware/auth.js';
import { AppError, asyncHandler } from '../../lib/errors.js';
import { getTranslations, upsertTranslations } from './translations.service.js';
import { prisma } from '../../lib/prisma.js';

const router = Router();

router.get(
  '/:entityType/:entityId',
  asyncHandler(async (req, res) => {
    const { entityType, entityId } = req.params;
    const locale = req.query.locale ? String(req.query.locale) : undefined;
    const byLocale = await getTranslations(entityType, entityId, locale);
    res.json({
      success: true,
      locales: SUPPORTED_LOCALES,
      translations: byLocale,
    });
  })
);

router.put(
  '/:entityType/:entityId/:locale',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { entityType, entityId, locale } = req.params;
    const body = trekTranslationUpsertSchema.parse({
      locale,
      fields: req.body.fields || req.body,
    });
    if (entityType === 'trek') {
      const trek = await prisma.trek.findFirst({
        where: { id: entityId },
      });
      if (!trek) throw new AppError('Trek not found', 404);
    }
    const translations = await upsertTranslations(
      entityType,
      entityId,
      body.locale,
      body.fields
    );
    res.json({ success: true, translations });
  })
);

export default router;