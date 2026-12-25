import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/auth.js';
import { createRateLimiter } from '../../middleware/rateLimit.js';
import { AppError, asyncHandler } from '../../lib/errors.js';
import { writeAudit } from '../audit/audit.service.js';
import { ChatbotError } from '../chatbot/errors.js';
import { COUNTRY_FILL_TABS, fillCountryTab } from './countryFill.service.js';

const router = Router();

const bodySchema = z.object({
  name: z.string().trim().min(2).max(80),
  tab: z.enum(COUNTRY_FILL_TABS),
  countryId: z.string().trim().min(1).max(40).optional(),
});

const limiter = createRateLimiter({
  windowMs: 60_000,
  max: 16,
  keyFn: (req) => `country-fill:${req.admin?.id || req.ip}`,
  message: 'Too many fill requests. Please wait a moment and try again.',
});

router.post(
  '/admin/fill-tab',
  requireAuth,
  limiter,
  asyncHandler(async (req, res) => {
    const body = bodySchema.parse(req.body);
    let result;
    try {
      result = await fillCountryTab(body);
    } catch (err) {
      if (err instanceof ChatbotError) throw new AppError('The AI service is not available right now.', 503);
      const status = err?.status || err?.response?.status;
      if (status === 429) throw new AppError('The AI service is busy. Please try again in a minute.', 429);
      if (err?.message === 'Model did not return JSON' || err instanceof SyntaxError) {
        throw new AppError('The AI draft could not be read. Try this tab again.', 502);
      }
      throw err;
    }

    if (!Object.keys(result.fields).length) {
      throw new AppError('The AI did not return usable fields for this tab. Try again.', 502);
    }

    await writeAudit({
      actorType: 'admin',
      actorId: req.admin?.id,
      action: 'country.fill_tab',
      meta: { tab: body.tab, fields: Object.keys(result.fields).length, sources: result.sources.length },
      requestId: req.requestId,
    });

    res.json({ success: true, tab: body.tab, fields: result.fields, sources: result.sources });
  })
);

export default router;
