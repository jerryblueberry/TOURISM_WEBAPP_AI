import { env } from '../config/env.js';
import { verifyAdminToken } from '../lib/jwt.js';
import { prisma } from '../lib/prisma.js';
import { AppError, asyncHandler } from '../lib/errors.js';

function getToken(req) {
  const cookie = req.cookies?.[env.cookieName];
  if (cookie) return cookie;
  const header = req.get('authorization');
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return null;
}

export const requireAuth = asyncHandler(async (req, res, next) => {
  const token = getToken(req);
  if (!token) throw new AppError('Unauthorized', 401);

  let payload;
  try {
    payload = await verifyAdminToken(token);
  } catch {
    throw new AppError('Invalid or expired token', 401);
  }

  const admin = await prisma.admin.findFirst({
    where: {
      id: payload.adminId,
      isActive: true,
    },
    select: { id: true, email: true, name: true, role: true, isActive: true, passwordChangedAt: true },
  });

  if (!admin) throw new AppError('Unauthorized', 401);
  if (admin.passwordChangedAt && payload.iat && payload.iat * 1000 < admin.passwordChangedAt.getTime() - 1000) {
    throw new AppError('Invalid or expired token', 401);
  }

  req.admin = { id: admin.id, email: admin.email, name: admin.name, role: admin.role, isActive: admin.isActive };
  next();
});

export const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = getToken(req);
  if (!token) return next();
  try {
    const payload = await verifyAdminToken(token);
    const admin = await prisma.admin.findFirst({
      where: { id: payload.adminId, isActive: true },
      select: { id: true, email: true, name: true, role: true, isActive: true },
    });
    if (admin) req.admin = admin;
  } catch {
    /* ignore */
  }
  next();
});
