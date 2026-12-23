import { Router } from 'express';
import { randomBytes } from 'crypto';
import bcrypt from 'bcryptjs';
import { inviteCreateSchema, acceptInviteSchema } from '@tourism/shared';
import { prisma } from '../../lib/prisma.js';
import { AppError, asyncHandler } from '../../lib/errors.js';
import { requireAuth } from '../../middleware/auth.js';
import { writeAudit } from '../audit/audit.service.js';
import { sendEmail } from '../email/mailer.js';
import { signAdminToken } from '../../lib/jwt.js';
import { env } from '../../config/env.js';

const router = Router();

function setAuthCookie(res, token) {
  res.cookie(env.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = inviteCreateSchema.parse(req.body);
    const email = body.email.toLowerCase();
    const expiresAt = new Date(Date.now() + (body.ttlHours || 72) * 60 * 60 * 1000);
    const token = randomBytes(24).toString('hex');
    const company = await prisma.companySettings.findUnique({ where: { id: 'company' } });

    const invite = await prisma.staffInvite.create({
      data: {
        email,
        role: body.role || 'EDITOR',
        token,
        expiresAt,
        invitedById: req.admin?.id || null,
      },
    });

    const acceptUrl = `${process.env.PUBLIC_APP_URL || 'http://localhost:3000'}/admin/login?invite=${token}`;

    await sendEmail({
      to: email,
      subject: `You're invited to ${company?.name || 'the admin'}`,
      html: `<p>You have been invited as <strong>${invite.role}</strong>.</p>
        <p><a href="${acceptUrl}">Accept invite</a> (token: ${token})</p>
        <p>Expires: ${expiresAt.toISOString()}</p>`,
      text: `Accept invite: ${acceptUrl} token ${token}`,
    }).catch(() => {});

    await writeAudit({
      actorType: 'admin',
      actorId: req.admin.id,
      action: 'staff.invite',
      meta: { email, role: invite.role, inviteId: invite.id },
      requestId: req.requestId,
    });

    res.status(201).json({
      success: true,
      invite: { id: invite.id, email, role: invite.role, expiresAt, token: env.nodeEnv === 'development' ? token : undefined },
    });
  })
);

const acceptRouter = Router();

acceptRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const body = acceptInviteSchema.parse(req.body);
    const invite = await prisma.staffInvite.findUnique({ where: { token: body.token } });
    if (!invite || invite.acceptedAt) throw new AppError('Invalid or used invite', 400);
    if (invite.expiresAt < new Date()) throw new AppError('Invite expired', 400);

    const email = invite.email.toLowerCase();
    if (body.email && body.email.toLowerCase() !== email) {
      throw new AppError('Email does not match invite', 400);
    }

    const passwordHash = await bcrypt.hash(body.password, 12);
    const name = body.name || email.split('@')[0];

    let admin = await prisma.admin.findUnique({ where: { email } });
    if (!admin) {
      admin = await prisma.admin.create({
        data: { email, passwordHash, name, role: invite.role },
      });
    } else {
      admin = await prisma.admin.update({
        where: { id: admin.id },
        data: { passwordHash, name, role: invite.role, isActive: true },
      });
    }

    await prisma.staffInvite.update({
      where: { id: invite.id },
      data: { acceptedAt: new Date() },
    });

    const jwt = await signAdminToken({ adminId: admin.id });
    setAuthCookie(res, jwt);

    await writeAudit({
      actorType: 'admin',
      actorId: admin.id,
      action: 'staff.invite.accept',
      meta: { inviteId: invite.id, email },
      requestId: req.requestId,
    });

    res.json({
      success: true,
      admin: { id: admin.id, email: admin.email, name: admin.name, role: admin.role },
      token: jwt,
    });
  })
);

export { acceptRouter };
export default router;