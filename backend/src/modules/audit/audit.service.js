import { prisma } from '../../lib/prisma.js';

export async function writeAudit({
  actorType,
  actorId = null,
  action,
  meta = {},
  ip = null,
  requestId = null,
}) {
  try {
    return await prisma.auditLog.create({
      data: {
        actorType,
        actorId,
        action,
        meta,
        ip,
        requestId,
      },
    });
  } catch (err) {
    console.error('[audit]', err.message);
    return null;
  }
}