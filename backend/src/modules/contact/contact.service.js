import { createHash } from 'crypto';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../lib/errors.js';
import { env } from '../../config/env.js';
import { enqueue, QUEUES } from '../jobs/boss.js';
import { contactAlertEmail, contactAutoReply } from '../email/mailer.js';

/** Durable (DB-backed) limits — hold across restarts and multiple API instances. */
export const LIMITS = {
  perIpPerHour: 5,
  perEmailPerDay: 5,
  minFillMs: 2500, // humans take longer than this to fill the form
  duplicateWindowMs: 24 * 60 * 60 * 1000,
};

export function hashIp(ip) {
  if (!ip) return null;
  return createHash('sha256').update(`${ip}|${env.jwtSecret}`).digest('hex').slice(0, 32);
}

/** Cheap heuristics only; real moderation is the admin SPAM status. */
export function assessSpam({ subject = '', message = '', startedAt, now = Date.now() }) {
  const signals = [];
  const links = (`${subject} ${message}`.match(/https?:\/\/|www\./gi) || []).length;
  if (links >= 2) signals.push(`links:${links}`);
  if (typeof startedAt === 'number' && now - startedAt < LIMITS.minFillMs) signals.push('fast-submit');
  if (/(.)\1{9,}/.test(message)) signals.push('repeated-chars');
  const isSpam = links >= 4 || (links >= 2 && signals.includes('fast-submit'));
  return { signals, isSpam };
}

export function appendNote(notes, text, by) {
  const list = Array.isArray(notes) ? notes : [];
  return [...list, { text, by: by || 'admin', at: new Date().toISOString() }];
}

async function notifyTeam(message) {
  const company = await prisma.companySettings.findUnique({ where: { id: 'company' } });
  const companyName = company?.name || 'Our team';
  const notifyTo =
    (company?.branding && typeof company.branding === 'object' ? company.branding.contactEmail : null) ||
    process.env.INQUIRY_NOTIFY_EMAIL;
  const base = (process.env.PUBLIC_SITE_URL || env.corsOrigins[0] || '').replace(/\/$/, '');
  const adminUrl = base ? `${base}/admin/messages?open=${message.id}` : '';

  if (notifyTo) {
    await enqueue(QUEUES.SEND_EMAIL, {
      to: notifyTo,
      ...contactAlertEmail({ companyName, message, adminUrl }),
    }).catch((err) => console.error('[contact] alert enqueue failed', err.message));
  }
  await enqueue(QUEUES.SEND_EMAIL, {
    to: message.email,
    ...contactAutoReply({ name: message.name, companyName, subject: message.subject }),
  }).catch((err) => console.error('[contact] auto-reply enqueue failed', err.message));
}

/**
 * Store a public contact message. Returns { id, deduped }.
 * Silent success for honeypot bots; 429 for durable-limit breaches.
 */
export async function createContactMessage(input, { ip, userAgent, referrer } = {}) {
  if (input.website) return { id: null, deduped: false, honeypot: true };

  const ipHash = hashIp(ip);
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [byIp, byEmail, duplicate] = await Promise.all([
    ipHash ? prisma.contactMessage.count({ where: { ipHash, createdAt: { gte: hourAgo } } }) : 0,
    prisma.contactMessage.count({ where: { email: input.email, createdAt: { gte: dayAgo } } }),
    prisma.contactMessage.findFirst({
      where: {
        email: input.email,
        message: input.message,
        createdAt: { gte: new Date(Date.now() - LIMITS.duplicateWindowMs) },
      },
      select: { id: true },
    }),
  ]);

  // Double-click / retry: report success without storing or emailing twice
  if (duplicate) return { id: duplicate.id, deduped: true };

  if (byIp >= LIMITS.perIpPerHour || byEmail >= LIMITS.perEmailPerDay) {
    throw new AppError('You have sent several messages recently. Please try again later.', 429, {
      code: 'RATE_LIMITED',
      retryAfter: 3600,
    });
  }

  const { signals, isSpam } = assessSpam(input);
  const row = await prisma.contactMessage.create({
    data: {
      name: input.name,
      email: input.email,
      subject: input.subject,
      message: input.message,
      status: isSpam ? 'SPAM' : 'NEW',
      ipHash,
      userAgent: userAgent ? String(userAgent).slice(0, 300) : null,
      locale: input.locale || null,
      landingPath: input.landingPath || null,
      referrer: referrer ? String(referrer).slice(0, 300) : null,
      spamSignals: signals,
      consentAt: new Date(),
    },
  });

  if (!isSpam) await notifyTeam(row);
  return { id: row.id, deduped: false };
}

export async function listContactMessages({ status, q, page = 1, pageSize = 20 } = {}) {
  const take = Math.min(Math.max(Number(pageSize) || 20, 1), 100);
  const skip = (Math.max(Number(page) || 1, 1) - 1) * take;

  // Default inbox hides spam + archived; ask explicitly for them
  const where = {};
  if (status && status !== 'ALL') where.status = status;
  else if (!status) where.status = { notIn: ['SPAM', 'ARCHIVED'] };

  const term = String(q || '').trim();
  if (term) {
    where.OR = [
      { name: { contains: term, mode: 'insensitive' } },
      { email: { contains: term, mode: 'insensitive' } },
      { subject: { contains: term, mode: 'insensitive' } },
      { message: { contains: term, mode: 'insensitive' } },
    ];
  }

  const [items, total, grouped] = await Promise.all([
    prisma.contactMessage.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      omit: { ipHash: true, userAgent: true },
    }),
    prisma.contactMessage.count({ where }),
    prisma.contactMessage.groupBy({ by: ['status'], _count: { _all: true } }),
  ]);

  const counts = { NEW: 0, READ: 0, REPLIED: 0, ARCHIVED: 0, SPAM: 0 };
  for (const g of grouped) counts[g.status] = g._count._all;

  return { items, total, page: Math.max(Number(page) || 1, 1), pageSize: take, counts };
}

export async function getContactMessage(id) {
  const item = await prisma.contactMessage.findUnique({ where: { id }, omit: { ipHash: true } });
  if (!item) throw new AppError('Message not found', 404);
  return item;
}

/** Status/notes update. Moving to READ/REPLIED stamps the matching timestamp once. */
export async function updateContactMessage(id, patch, adminEmail) {
  const existing = await prisma.contactMessage.findUnique({ where: { id } });
  if (!existing) throw new AppError('Message not found', 404);

  const data = {};
  if (patch.status && patch.status !== existing.status) {
    data.status = patch.status;
    if (patch.status === 'READ' && !existing.readAt) data.readAt = new Date();
    if (patch.status === 'REPLIED') {
      data.repliedAt = new Date();
      if (!existing.readAt) data.readAt = new Date();
    }
  }
  if (patch.note) data.notes = appendNote(existing.notes, patch.note, adminEmail);

  if (!Object.keys(data).length) return existing;
  return prisma.contactMessage.update({ where: { id }, data, omit: { ipHash: true } });
}

/** Opening a NEW message marks it READ (idempotent). */
export async function openContactMessage(id) {
  const item = await getContactMessage(id);
  if (item.status !== 'NEW') return item;
  return updateContactMessage(id, { status: 'READ' });
}

export function unreadContactCount() {
  return prisma.contactMessage.count({ where: { status: 'NEW' } });
}

export const BULK_ACTIONS = ['read', 'unread', 'archive', 'spam', 'notSpam', 'delete', 'readAll'];

/** What each bulk action does to a row. Pure, so it is easy to test. */
export function bulkPlan(action) {
  switch (action) {
    case 'read':
    case 'readAll':
    case 'notSpam':
      return { status: 'READ' };
    case 'unread':
      return { status: 'NEW' };
    case 'archive':
      return { status: 'ARCHIVED' };
    case 'spam':
      return { status: 'SPAM' };
    case 'delete':
      return { remove: true };
    default:
      throw new AppError('Unknown action', 400);
  }
}

/** Act on several messages at once. `readAll` ignores ids and marks every unread message as read. */
export async function bulkUpdateContactMessages({ ids = [], action }) {
  const plan = bulkPlan(action);
  const now = new Date();
  if (action === 'readAll') {
    const r = await prisma.contactMessage.updateMany({ where: { status: 'NEW' }, data: { status: 'READ', readAt: now } });
    return { count: r.count };
  }
  const list = [...new Set(ids)].slice(0, 100);
  if (!list.length) return { count: 0 };
  if (plan.remove) {
    const r = await prisma.contactMessage.deleteMany({ where: { id: { in: list } } });
    return { count: r.count };
  }
  const r = await prisma.contactMessage.updateMany({
    where: { id: { in: list } },
    data: { status: plan.status, ...(plan.status === 'READ' ? { readAt: now } : {}) },
  });
  return { count: r.count };
}
