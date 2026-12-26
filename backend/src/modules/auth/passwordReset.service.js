import { createHash, randomBytes, randomInt, timingSafeEqual } from 'crypto';
import bcrypt from 'bcryptjs';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../lib/errors.js';
import { env } from '../../config/env.js';
import { resolveProvider, sendEmail, escapeHtml } from '../email/mailer.js';
import { assertNewPassword } from './passwordPolicy.js';

const CODE_TTL_MS = 10 * 60 * 1000;
const TOKEN_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const RESEND_MS = 60 * 1000;
export const GENERIC_RESET_MESSAGE =
  'If that email belongs to the admin account, a 6-digit code was sent. It expires in 10 minutes.';

function pepper() {
  return env.jwtSecret;
}

export function hashSecret(value) {
  return createHash('sha256').update(`${pepper()}:${value}`).digest('hex');
}

export function secretsMatch(plain, hash) {
  const left = Buffer.from(hashSecret(plain), 'hex');
  const right = Buffer.from(String(hash || ''), 'hex');
  return left.length === right.length && timingSafeEqual(left, right);
}

export function makeCode() {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

export function makeToken() {
  return randomBytes(32).toString('hex');
}

/** Production resets go only to the seeded admin inbox. */
export function allowedResetEmail(email) {
  const requested = String(email || '').trim().toLowerCase();
  const locked = String(process.env.SEED_ADMIN_EMAIL || '').trim().toLowerCase();
  if (!requested) return '';
  if (locked && requested !== locked) return '';
  return requested;
}

function mailReady() {
  const provider = resolveProvider();
  if (provider === 'smtp' || provider === 'resend') return true;
  return env.nodeEnv !== 'production';
}

function resetEmail({ name, code }) {
  const safeName = escapeHtml(name || 'Admin');
  const safeCode = escapeHtml(code);
  return {
    subject: 'Your Yatra Himalaya admin code',
    text: `Hi ${name || 'Admin'},\n\nYour admin password code is ${code}. It expires in 10 minutes.\n\nIf you did not ask for this, you can ignore this email.\n`,
    html: `<p>Hi ${safeName},</p>
      <p>Your admin password code is:</p>
      <p style="font-size:28px;letter-spacing:6px;font-weight:700">${safeCode}</p>
      <p>It expires in 10 minutes. If you did not ask for this, you can ignore this email.</p>`,
  };
}

async function deliverCode(admin, code) {
  if (!mailReady()) {
    throw new AppError('Password email is not configured.', 503);
  }
  const message = resetEmail({ name: admin.name, code });
  const result = await sendEmail({
    to: admin.email,
    subject: message.subject,
    html: message.html,
    text: message.text,
  });
  if (env.nodeEnv !== 'production' && resolveProvider() === 'console') {
    console.log(`[auth] Admin password code for ${admin.email}: ${code}`);
  }
  return result;
}

async function latestOpen(adminId, purpose) {
  return prisma.passwordReset.findFirst({
    where: { adminId, purpose, consumedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
  });
}

async function issueCode(admin, purpose) {
  const open = await latestOpen(admin.id, purpose);
  if (open && Date.now() - open.createdAt.getTime() < RESEND_MS) {
    throw new AppError('Please wait a minute before requesting another code.', 429);
  }
  await prisma.passwordReset.updateMany({
    where: { adminId: admin.id, purpose, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  const code = makeCode();
  await prisma.passwordReset.create({
    data: {
      adminId: admin.id,
      purpose,
      codeHash: hashSecret(code),
      expiresAt: new Date(Date.now() + CODE_TTL_MS),
    },
  });
  await deliverCode(admin, code);
}

export async function requestPasswordReset(email) {
  const allowed = allowedResetEmail(email);
  if (!allowed || !mailReady()) return { message: GENERIC_RESET_MESSAGE };
  const admin = await prisma.admin.findUnique({ where: { email: allowed } });
  if (!admin?.isActive) return { message: GENERIC_RESET_MESSAGE };
  try {
    await issueCode(admin, 'reset');
  } catch (error) {
    if (error.status === 429) return { message: GENERIC_RESET_MESSAGE };
    console.error('[auth] Password reset email failed:', error.message);
  }
  return { message: GENERIC_RESET_MESSAGE };
}

async function consumeCode(admin, purpose, code) {
  const row = await latestOpen(admin.id, purpose);
  if (!row) throw new AppError('That code is invalid or has expired.', 400);
  if (row.attempts >= MAX_ATTEMPTS) {
    await prisma.passwordReset.update({ where: { id: row.id }, data: { consumedAt: new Date() } });
    throw new AppError('That code is invalid or has expired.', 400);
  }
  const ok = secretsMatch(String(code || '').trim(), row.codeHash);
  if (!ok) {
    const attempts = row.attempts + 1;
    await prisma.passwordReset.update({
      where: { id: row.id },
      data: { attempts, ...(attempts >= MAX_ATTEMPTS ? { consumedAt: new Date() } : {}) },
    });
    throw new AppError('That code is invalid or has expired.', 400);
  }
  return row;
}

export async function verifyPasswordReset({ email, code }) {
  const allowed = allowedResetEmail(email);
  const admin = allowed ? await prisma.admin.findUnique({ where: { email: allowed } }) : null;
  if (!admin?.isActive) throw new AppError('That code is invalid or has expired.', 400);
  const row = await consumeCode(admin, 'reset', code);
  const token = makeToken();
  await prisma.passwordReset.update({
    where: { id: row.id },
    data: { tokenHash: hashSecret(token), expiresAt: new Date(Date.now() + TOKEN_TTL_MS) },
  });
  return { resetToken: token };
}

export async function completePasswordReset({ email, resetToken, password }) {
  const allowed = allowedResetEmail(email);
  const admin = allowed ? await prisma.admin.findUnique({ where: { email: allowed } }) : null;
  if (!admin?.isActive) throw new AppError('That reset link is invalid or has expired.', 400);
  assertNewPassword(password, { email: admin.email });
  const row = await latestOpen(admin.id, 'reset');
  if (!row?.tokenHash || !secretsMatch(String(resetToken || ''), row.tokenHash)) {
    throw new AppError('That reset link is invalid or has expired.', 400);
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.$transaction([
    prisma.admin.update({
      where: { id: admin.id },
      data: { passwordHash, passwordChangedAt: new Date() },
    }),
    prisma.passwordReset.update({ where: { id: row.id }, data: { consumedAt: new Date() } }),
    prisma.passwordReset.updateMany({
      where: { adminId: admin.id, consumedAt: null },
      data: { consumedAt: new Date() },
    }),
  ]);
  return { message: 'Password updated. Sign in with the new password.' };
}

export async function requestPasswordChange(adminId) {
  const admin = await prisma.admin.findFirst({ where: { id: adminId, isActive: true } });
  if (!admin) throw new AppError('Unauthorized', 401);
  const locked = allowedResetEmail(admin.email);
  if (!locked) throw new AppError('Password codes can be sent only to the admin email.', 403);
  await issueCode(admin, 'change');
  return { message: 'A 6-digit code was sent to the admin email. It expires in 10 minutes.' };
}

export async function completePasswordChange(adminId, { currentPassword, code, password }) {
  const admin = await prisma.admin.findFirst({ where: { id: adminId, isActive: true } });
  if (!admin) throw new AppError('Unauthorized', 401);
  const matches = await bcrypt.compare(String(currentPassword || ''), admin.passwordHash);
  if (!matches) throw new AppError('Current password is incorrect.', 400);
  if (currentPassword === password) throw new AppError('Choose a password that is different from the current one.', 400);
  assertNewPassword(password, { email: admin.email });
  const row = await consumeCode(admin, 'change', code);
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.$transaction([
    prisma.admin.update({
      where: { id: admin.id },
      data: { passwordHash, passwordChangedAt: new Date() },
    }),
    prisma.passwordReset.update({ where: { id: row.id }, data: { consumedAt: new Date() } }),
  ]);
  return { message: 'Password updated. Sign in again with the new password.' };
}
