import { Router } from 'express';
import { inquiryCreateSchema, inquiryUpdateSchema } from '@tourism/shared';
import { prisma } from '../../lib/prisma.js';
import { AppError, asyncHandler } from '../../lib/errors.js';
import { requireAuth } from '../../middleware/auth.js';
import { enqueue, QUEUES } from '../jobs/boss.js';
import { inquiryAlertEmail, inquiryAutoReply } from '../email/mailer.js';
import { writeAudit } from '../audit/audit.service.js';
import { appendNote } from '../contact/contact.service.js';

const router = Router();

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const body = inquiryCreateSchema.parse(req.body);
    if (body.website) {
      // honeypot tripped
      return res.json({ success: true });
    }

    const inquiry = await prisma.inquiry.create({
      data: {
        name: body.name,
        email: body.email,
        phone: body.phone,
        message: body.message,
        trekId: body.trekId || null,
        travelerCountry: body.travelerCountry,
        landingPath: body.landingPath,
        referrer: body.referrer,
        utmSource: body.utmSource,
        utmMedium: body.utmMedium,
        utmCampaign: body.utmCampaign,
        consentAt: new Date(),
      },
    });

    const company = await prisma.companySettings.findUnique({ where: { id: 'company' } });
    const companyName = company?.name || 'Our team';

    const trek = body.trekId
      ? await prisma.trek.findFirst({ where: { id: body.trekId } })
      : null;

    const alert = inquiryAlertEmail({
      companyName,
      inquiry,
      trekTitle: trek?.title,
    });
    const reply = inquiryAutoReply({ name: body.name, companyName });

    const notifyTo =
      (company?.branding && typeof company.branding === 'object'
        ? company.branding.contactEmail
        : null) || process.env.INQUIRY_NOTIFY_EMAIL;
    if (notifyTo) {
      await enqueue(QUEUES.SEND_EMAIL, { to: notifyTo, ...alert }).catch(() => {});
    }
    await enqueue(QUEUES.SEND_EMAIL, { to: body.email, ...reply }).catch(() => {});

    res.status(201).json({ success: true, id: inquiry.id });
  })
);

router.post(
  '/whatsapp-click',
  asyncHandler(async (req, res) => {
    const { inquiryId, trekId, landingPath } = req.body || {};
    if (inquiryId) {
      await prisma.inquiry.updateMany({
        where: { id: inquiryId },
        data: { whatsappClicked: true },
      });
    } else {
      await prisma.inquiry.create({
        data: {
          name: 'WhatsApp Click',
          email: 'whatsapp@track.local',
          trekId: trekId || null,
          landingPath,
          whatsappClicked: true,
          status: 'CLOSED',
        },
      });
    }
    res.json({ success: true });
  })
);

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const items = await prisma.inquiry.findMany({
      where: {},
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { trek: { select: { id: true, title: true, slug: true } } },
    });
    res.json({ success: true, items });
  })
);

router.patch(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const patch = inquiryUpdateSchema.parse(req.body);
    const existing = await prisma.inquiry.findFirst({
      where: { id: req.params.id },
    });
    if (!existing) throw new AppError('Not found', 404);
    const item = await prisma.inquiry.update({
      where: { id: existing.id },
      data: {
        status: patch.status ?? existing.status,
        notes: patch.note ? appendNote(existing.notes, patch.note, req.admin?.email) : (patch.notes ?? existing.notes),
      },
    });
    await writeAudit({
      actorType: 'admin',
      actorId: req.admin?.id,
      action: 'inquiry.update',
      meta: { id: item.id, status: item.status, noted: Boolean(patch.note) },
      requestId: req.requestId,
    });
    res.json({ success: true, item });
  })
);

export default router;