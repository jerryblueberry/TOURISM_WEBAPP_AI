import { ZodError } from 'zod';
import { AppError } from '../lib/errors.js';

/** Friendly responses for common Prisma failures (never leak the query to the client). */
function prismaResponse(err) {
  if (err?.code === 'P2002') {
    const fields = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'value';
    return { status: 409, error: `Already exists: another record already uses this ${fields}. Choose a different one.` };
  }
  if (err?.code === 'P2025') return { status: 404, error: 'Record not found' };
  if (err?.code === 'P2003') return { status: 400, error: 'This record references something that does not exist' };
  if (err?.name === 'PrismaClientValidationError') {
    return { status: 400, error: 'Some of the submitted data is not valid for this record.' };
  }
  return null;
}

export function notFoundHandler(req, res) {
  res.status(404).json({ success: false, error: `Not found: ${req.method} ${req.path}` });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: err.flatten(),
    });
  }

  if (err instanceof AppError) {
    return res.status(err.status).json({
      success: false,
      error: err.message,
      details: err.details,
    });
  }

  const prisma = prismaResponse(err);
  if (prisma) {
    console.warn('[api] prisma:', err.code || err.name, err.message?.split('\n').slice(-2).join(' ').trim());
    return res.status(prisma.status).json({ success: false, error: prisma.error });
  }

  console.error('[api]', err);
  res.status(500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
}
