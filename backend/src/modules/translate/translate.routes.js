import { Router } from 'express';
import { z } from 'zod';
import { SUPPORTED_LOCALES } from '@tourism/shared';
import { requireAuth } from '../../middleware/auth.js';
import { createRateLimiter } from '../../middleware/rateLimit.js';
import { AppError, asyncHandler } from '../../lib/errors.js';
import { writeAudit } from '../audit/audit.service.js';
import { translateItems, flatten } from './translate.service.js';
import { ChatbotError } from '../chatbot/errors.js';

const router = Router();

export const TRANSLATE_LIMITS = {
  maxKeys: 300,
  maxSegments: 600,
  maxTotalChars: 40_000,
  maxSegmentChars: 6_000,
};

const bodySchema = z.object({
  source: z.enum(SUPPORTED_LOCALES).default('en'),
  target: z.enum(SUPPORTED_LOCALES),
  /** Short hint for the model, e.g. "country profile for Nepal". */
  context: z.string().trim().max(200).optional(),
  items: z
    .record(z.string().min(1).max(200), z.unknown())
    .refine((o) => Object.keys(o).length > 0, 'items must not be empty')
    .refine((o) => Object.keys(o).length <= TRANSLATE_LIMITS.maxKeys, 'Too many fields'),
});

// AI calls are expensive: 12 requests / minute / admin.
const limiter = createRateLimiter({
  windowMs: 60_000,
  max: 12,
  keyFn: (req) => `translate:${req.admin?.id || req.ip}`,
  message: 'Too many translation requests. Please wait a moment and try again.',
});

router.post(
  '/',
  requireAuth,
  limiter,
  asyncHandler(async (req, res) => {
    const body = bodySchema.parse(req.body);
    if (body.source === body.target) throw new AppError('Source and target language are the same', 400);

    const { segments } = flatten(body.items);
    const totalChars = segments.reduce((n, s) => n + s.text.length, 0);
    if (segments.length > TRANSLATE_LIMITS.maxSegments || totalChars > TRANSLATE_LIMITS.maxTotalChars) {
      throw new AppError('Too much content to translate at once. Translate one tab at a time.', 413);
    }
    if (segments.some((s) => s.text.length > TRANSLATE_LIMITS.maxSegmentChars)) {
      throw new AppError('One of the fields is too long to translate.', 413);
    }

    let result;
    try {
      result = await translateItems(body.items, body);
    } catch (err) {
      if (err instanceof ChatbotError) {
        throw new AppError('The AI translation service is not available right now.', 503);
      }
      const status = err?.status || err?.response?.status;
      if (status === 429) throw new AppError('The AI service is busy. Please try again in a minute.', 429);
      throw err;
    }

    await writeAudit({
      actorType: 'admin',
      actorId: req.admin?.id,
      action: 'content.translate',
      meta: {
        source: body.source,
        target: body.target,
        fields: Object.keys(body.items).length,
        chars: totalChars,
        translated: result.stats.translated,
        failed: result.stats.failed.length,
      },
      requestId: req.requestId,
    });

    res.json({ success: true, ...result });
  })
);

export default router;
