import { prisma } from '../../../lib/prisma.js';
import { AppError } from '../../../lib/errors.js';
import { env } from '../../../config/env.js';
import { enqueue, QUEUES } from '../../jobs/boss.js';
import { assessSpam, hashIp, LIMITS } from '../../contact/contact.service.js';
import { chatReplyEmail, chatRequestEmail, sendEmail } from '../../email/mailer.js';
import { appendMessage, getOrCreateSession } from '../memory/sessions.js';
import { getChatbotSettings } from '../settings.js';

/**
 * Live chat with the team, inside the same conversation as the assistant.
 *   BOT      the assistant answers
 *   WAITING  the visitor asked for the team; the assistant keeps helping until someone takes over
 *   TEAM     someone from the team replies and the assistant stays silent
 * Message roles: user, assistant, team (written by us) and notice ("Asha joined the chat").
 */
const HOUR = 60 * 60 * 1000;
/** A visitor whose chat window checked in this recently is still there. */
const ONLINE_MS = 20_000;
/** Replies the visitor has not seen after this long are emailed, several at once if there are more. */
const EMAIL_AFTER_SEC = 90;

export const withTeam = (session) => session?.status === 'TEAM';
const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || '';
const plain = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

async function companyMail(db) {
  const [company, { contact }] = await Promise.all([db.companySettings.findUnique({ where: { id: 'company' }, select: { name: true, branding: true } }), getChatbotSettings()]);
  return { companyName: company?.name || 'Yatra Himalaya', address: plain(company?.branding).contactEmail || process.env.INQUIRY_NOTIFY_EMAIL || contact.email || null };
}

const siteUrl = () => (process.env.PUBLIC_SITE_URL || env.corsOrigins[0] || '').replace(/\/$/, '');

/** What a visitor may see of a message. */
export function toVisitor(m) {
  const meta = plain(m.meta);
  return {
    id: m.id,
    role: m.role,
    content: m.content,
    at: m.createdAt,
    ...(m.role === 'team' ? { by: firstName(meta.by) || undefined } : {}),
    ...(m.role === 'assistant' ? { pages: meta.pages || [], choices: meta.choices || undefined, agent: meta.agent || undefined } : {}),
  };
}

export function chatState(session) {
  return { status: session.status, name: session.visitorName || undefined, teamName: firstName(session.teamName) || undefined };
}

/** The visitor asks to talk to a person. Same limits as the contact form. */
export async function requestTeam(input, { ip, db = prisma, queue = enqueue } = {}) {
  // Filled in by bots only: pretend it worked.
  if (input.website) return { sessionId: input.sessionId || null, status: 'WAITING', messages: [] };
  const { signals, isSpam } = assessSpam(input);
  if (isSpam || signals.some((s) => s.startsWith('links:'))) throw new AppError('Please send your message without links.', 400);

  const ipHash = hashIp(ip);
  const since = (ms) => ({ gte: new Date(Date.now() - ms) });
  const asked = (key, equals, ms) => db.chatMessage.count({ where: { role: 'user', createdAt: since(ms), meta: { path: ['teamRequest', key], equals } } });
  const [byIp, byEmail] = await Promise.all([ipHash ? asked('ipHash', ipHash, HOUR) : 0, asked('email', input.email, 24 * HOUR)]);
  if (byIp >= LIMITS.perIpPerHour || byEmail >= LIMITS.perEmailPerDay) {
    throw new AppError('You have sent several messages recently. Please try again later.', 429, { code: 'RATE_LIMITED', retryAfter: 3600 });
  }

  const before = await getOrCreateSession({ anonymousId: input.sessionId });
  const alreadyWaiting = before.status !== 'BOT';
  const message = await appendMessage(before.id, { role: 'user', content: input.message, meta: { teamRequest: { ipHash, email: input.email, path: input.pagePath || null } } });
  const session = await db.chatSession.update({
    where: { id: before.id },
    data: {
      status: withTeam(before) ? 'TEAM' : 'WAITING',
      visitorName: input.name,
      visitorEmail: input.email,
      unread: true,
      requestedAt: before.requestedAt && alreadyWaiting ? before.requestedAt : new Date(),
      visitorSeenAt: new Date(),
    },
  });
  const added = [message];
  if (!alreadyWaiting) {
    added.push(
      await appendMessage(session.id, {
        role: 'notice',
        content: `Thank you, ${firstName(input.name)}. Our team has your message. We will reply here, and by email to ${input.email} if you leave.`,
      })
    );
    const { companyName, address } = await companyMail(db);
    const base = siteUrl();
    if (address) {
      await queue(QUEUES.SEND_EMAIL, {
        to: address,
        ...chatRequestEmail({ companyName, name: input.name, email: input.email, message: input.message, adminUrl: base ? `${base}/admin/chatbot?tab=conversations&open=${session.id}` : '' }),
      }).catch((err) => console.error('[chat] alert not queued:', err.message));
    }
  }
  return { sessionId: session.anonymousId, ...chatState(session), messages: added.map(toVisitor) };
}

/** A visitor's message while the team is replying: stored for the team, with no answer from the assistant. */
export async function messageForTeam(session, text, { db = prisma } = {}) {
  const message = await appendMessage(session.id, { role: 'user', content: text });
  await db.chatSession.update({ where: { id: session.id }, data: { unread: true, visitorSeenAt: new Date() } });
  return message;
}

/** The visitor's own chat, to restore it after a reload and to pick up replies. `after` returns only newer messages. */
export async function visitorThread(anonymousId, { after, seen = false, db = prisma } = {}) {
  const session = await db.chatSession.findUnique({ where: { anonymousId } });
  if (!session || (session.expiresAt && session.expiresAt < new Date())) throw new AppError('Chat not found', 404);
  const rows = await db.chatMessage.findMany({
    where: { sessionId: session.id, ...(after ? { createdAt: { gt: after } } : {}) },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  if (seen) await db.chatSession.update({ where: { id: session.id }, data: { visitorSeenAt: new Date() } });
  return { ...chatState(session), messages: rows.reverse().map(toVisitor) };
}

/* ---------- Admin ---------- */

const FILTERS = {
  team: { status: { in: ['WAITING', 'TEAM'] } },
  unhelpful: { feedback: { some: { rating: { lt: 0 } } } },
  all: {},
};
export const CONVERSATION_FILTERS = Object.keys(FILTERS);

const isOnline = (session) => Boolean(session.visitorSeenAt) && Date.now() - session.visitorSeenAt.getTime() < ONLINE_MS;
const summary = (s) => ({
  id: s.id,
  name: s.visitorName,
  email: s.visitorEmail,
  status: s.status,
  teamName: s.teamName,
  unread: s.unread,
  online: isOnline(s),
  trekSlug: s.trekSlug,
  requestedAt: s.requestedAt,
  createdAt: s.createdAt,
  lastMessageAt: s.lastMessageAt,
});

export async function listConversations({ filter = 'all', q = '', page = 1, pageSize = 20 } = {}, db = prisma) {
  const term = q.trim();
  const like = { contains: term, mode: 'insensitive' };
  const where = {
    lastMessageAt: { not: null },
    ...FILTERS[filter],
    ...(term ? { OR: [{ visitorName: like }, { visitorEmail: like }, { messages: { some: { content: like } } }] } : {}),
  };
  const [rows, total] = await Promise.all([
    db.chatSession.findMany({
      where,
      orderBy: [...(filter === 'team' ? [{ unread: 'desc' }] : []), { lastMessageAt: 'desc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { messages: { where: { role: { not: 'notice' } }, orderBy: { createdAt: 'desc' }, take: 1 }, _count: { select: { messages: true } } },
    }),
    db.chatSession.count({ where }),
  ]);
  return {
    items: rows.map((s) => ({ ...summary(s), count: s._count.messages, last: s.messages[0] ? { role: s.messages[0].role, content: s.messages[0].content.slice(0, 160) } : null })),
    total,
    page,
    pageSize,
    waiting: await waitingCount(db),
  };
}

/** Chats that need a person: asked for the team, or wrote again while we are replying. */
export function waitingCount(db = prisma) {
  return db.chatSession.count({ where: { OR: [{ status: 'WAITING' }, { status: 'TEAM', unread: true }] } });
}

async function find(id, db) {
  const session = await db.chatSession.findUnique({ where: { id } });
  if (!session) throw new AppError('Conversation not found', 404);
  return session;
}

export async function getConversation(id, db = prisma) {
  const session = await find(id, db);
  const [messages, feedback] = await Promise.all([
    db.chatMessage.findMany({ where: { sessionId: id }, orderBy: { createdAt: 'desc' }, take: 300 }),
    db.chatFeedback.findMany({ where: { sessionId: id }, orderBy: { createdAt: 'desc' }, take: 1 }),
  ]);
  if (session.unread) await db.chatSession.update({ where: { id }, data: { unread: false } });
  return {
    ...summary({ ...session, unread: false }),
    rating: feedback[0]?.rating ?? null,
    messages: messages.reverse().map((m) => {
      const meta = plain(m.meta);
      return { id: m.id, role: m.role, content: m.content, at: m.createdAt, by: meta.by || null, confidence: meta.confidence || null, status: meta.status || null, form: meta.agent?.intent || null, page: meta.teamRequest?.path || null };
    }),
  };
}

const displayName = (admin) => admin?.name || 'Our team';

export async function takeOver(id, admin, db = prisma) {
  const session = await find(id, db);
  if (withTeam(session)) return session;
  const teamName = displayName(admin);
  const updated = await db.chatSession.update({ where: { id }, data: { status: 'TEAM', teamName, unread: false } });
  await appendMessage(id, { role: 'notice', content: `${firstName(teamName)} from our team joined the chat.` });
  return updated;
}

/** Replying to a chat nobody has taken yet takes it over. */
export async function replyAsTeam(id, text, admin, { db = prisma, queue = enqueue } = {}) {
  const session = await takeOver(id, admin, db);
  const message = await appendMessage(id, { role: 'team', content: text, meta: { by: displayName(admin) } });
  await db.chatSession.update({ where: { id }, data: { unread: false, teamName: displayName(admin) } });
  if (session.visitorEmail) {
    await queue(QUEUES.CHAT_REPLY_EMAIL, { sessionId: id }, { startAfter: EMAIL_AFTER_SEC }).catch((err) => console.error('[chat] reply email not queued:', err.message));
  }
  return message;
}

export async function handBack(id, db = prisma) {
  const session = await find(id, db);
  if (session.status === 'BOT') return session;
  const updated = await db.chatSession.update({ where: { id }, data: { status: 'BOT', unread: false } });
  await appendMessage(id, { role: 'notice', content: withTeam(session) ? 'Our team left the chat. The assistant can help you again.' : 'The assistant is here to help you.' });
  return updated;
}

/** Background job: email the replies a visitor has not seen because they left. Safe to run more than once. */
export async function emailUnseenReplies({ sessionId }, { db = prisma, mail = sendEmail } = {}) {
  const session = await db.chatSession.findUnique({ where: { id: sessionId } });
  if (!session?.visitorEmail) return 0;
  const since = new Date(Math.max(session.visitorSeenAt?.getTime() || 0, session.repliesEmailedAt?.getTime() || 0));
  const replies = await db.chatMessage.findMany({ where: { sessionId, role: 'team', createdAt: { gt: since } }, orderBy: { createdAt: 'asc' } });
  if (!replies.length) return 0;
  const { companyName, address } = await companyMail(db);
  await mail({
    to: session.visitorEmail,
    ...(address ? { replyTo: address } : {}),
    ...chatReplyEmail({ companyName, name: firstName(session.visitorName), replies: replies.map((r) => r.content), siteUrl: siteUrl() }),
  });
  await db.chatSession.update({ where: { id: sessionId }, data: { repliesEmailedAt: replies[replies.length - 1].createdAt } });
  return replies.length;
}
