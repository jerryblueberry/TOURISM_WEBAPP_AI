import { Router } from 'express';
import { twoFactorVerifySchema } from '@tourism/shared';
import { prisma } from '../../lib/prisma.js';
import { AppError, asyncHandler } from '../../lib/errors.js';
import { requireAuth } from '../../middleware/auth.js';
import {
  generateTotpSecret,
  otpauthUrl,
  qrDataUrlPlaceholder,
  verifyTotp,
} from '../../lib/totp.js';

const router = Router();

/** 2FA state stored on Admin (OWNER only). */
async function requireOwnerAdmin(req) {
  if (req.admin.role !== 'OWNER') {
    throw new AppError('OWNER role required for 2FA', 403);
  }
  const admin = await prisma.admin.findUnique({ where: { id: req.admin.id } });
  if (!admin) throw new AppError('Unauthorized', 401);
  return admin;
}

async function companyIssuer() {
  const company = await prisma.companySettings.findUnique({ where: { id: 'company' } });
  return company?.name || 'Tourism Admin';
}

router.post(
  '/setup',
  requireAuth,
  asyncHandler(async (req, res) => {
    const admin = await requireOwnerAdmin(req);
    const secret = admin.totpSecret || generateTotpSecret();
    if (!admin.totpSecret) {
      await prisma.admin.update({
        where: { id: admin.id },
        data: { totpSecret: secret, totpEnabled: false },
      });
    }
    const issuer = await companyIssuer();
    const otpauth = otpauthUrl({ label: admin.email, issuer, secret });
    res.json({
      success: true,
      secret,
      otpauthUrl: otpauth,
      qrUrl: qrDataUrlPlaceholder(otpauth),
      enabled: admin.totpEnabled,
    });
  })
);

router.post(
  '/verify',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = twoFactorVerifySchema.parse(req.body);
    const admin = await requireOwnerAdmin(req);
    if (!admin.totpSecret) throw new AppError('Run 2FA setup first', 400);
    if (!verifyTotp(admin.totpSecret, body.code)) throw new AppError('Invalid code', 401);
    await prisma.admin.update({ where: { id: admin.id }, data: { totpEnabled: true } });
    res.json({ success: true, enabled: true });
  })
);

router.post(
  '/disable',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = twoFactorVerifySchema.parse(req.body);
    const admin = await requireOwnerAdmin(req);
    if (!admin.totpSecret || !verifyTotp(admin.totpSecret, body.code)) {
      throw new AppError('Invalid code', 401);
    }
    await prisma.admin.update({
      where: { id: admin.id },
      data: { totpEnabled: false, totpSecret: null },
    });
    res.json({ success: true, enabled: false });
  })
);

export default router;