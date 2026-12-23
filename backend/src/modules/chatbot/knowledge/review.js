import { UNANSWERED_PREFIX } from '@tourism/shared';
import { prisma } from '../../../lib/prisma.js';
import { looksLikeSmalltalk } from '../generation/smalltalk.js';

/**
 * "To review": conversations where the assistant could not help, so the team can write the missing answer.
 * Three reasons, strongest first: a traveller marked the chat "not helpful", the assistant had no answer,
 * or it said it was not confident. Booking flows are skipped. Dismissed or answered ones are hidden.
 */
const REASON_RANK = { not_helpful: 0, unanswered: 1, low_confidence: 2 };
const DAYS = 60;

export function normaliseQuestion(q) {
  return String(q || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

/** rows: [{ messageId, question, answer, reason, at }] -> grouped by question, most urgent first */
export function groupReviewRows(rows) {
  const groups = new Map();
  for (const r of rows) {
    const key = normaliseQuestion(r.question);
    // Greetings and thanks are not missing knowledge.
    if (!key || looksLikeSmalltalk(r.question)) continue;
    const g = groups.get(key) || { key, question: r.question, answer: r.answer, reason: r.reason, count: 0, lastAt: r.at, messageIds: [] };
    g.count += 1;
    g.messageIds.push(r.messageId);
    if (REASON_RANK[r.reason] < REASON_RANK[g.reason]) g.reason = r.reason;
    if (r.at > g.lastAt) {
      g.lastAt = r.at;
      g.question = r.question;
      g.answer = r.answer;
    }
    groups.set(key, g);
  }
  return [...groups.values()].sort((a, b) => REASON_RANK[a.reason] - REASON_RANK[b.reason] || b.count - a.count || b.lastAt - a.lastAt);
}

const isOpen = (m) => !['dismissed', 'answered'].includes(m.meta?.review) && !m.meta?.agent;

async function questionBefore(db, message) {
  const q = await db.chatMessage.findFirst({
    where: { sessionId: message.sessionId, role: 'user', createdAt: { lte: message.createdAt } },
    orderBy: { createdAt: 'desc' },
  });
  return q?.content || null;
}

export async function listReviewQuestions({ db = prisma, now = () => new Date() } = {}) {
  const since = new Date(now().getTime() - DAYS * 24 * 60 * 60 * 1000);
  const [weak, unhappy] = await Promise.all([
    db.chatMessage.findMany({
      where: {
        role: 'assistant',
        createdAt: { gte: since },
        OR: [{ meta: { path: ['confidence'], equals: 'low' } }, { content: { startsWith: UNANSWERED_PREFIX } }],
      },
      orderBy: { createdAt: 'desc' },
      take: 150,
    }),
    db.chatFeedback.findMany({ where: { rating: { lt: 0 }, createdAt: { gte: since } }, orderBy: { createdAt: 'desc' }, take: 60 }),
  ]);

  const rows = [];
  for (const m of weak.filter(isOpen)) {
    const question = await questionBefore(db, m);
    if (!question) continue;
    rows.push({
      messageId: m.id,
      question,
      answer: m.content,
      reason: m.content.startsWith(UNANSWERED_PREFIX) ? 'unanswered' : 'low_confidence',
      at: m.createdAt,
    });
  }
  for (const f of unhappy) {
    const m = await db.chatMessage.findFirst({
      where: { sessionId: f.sessionId, role: 'assistant', createdAt: { lte: f.createdAt } },
      orderBy: { createdAt: 'desc' },
    });
    if (!m || !isOpen(m)) continue;
    const question = await questionBefore(db, m);
    if (question) rows.push({ messageId: m.id, question, answer: m.content, reason: 'not_helpful', at: m.createdAt });
  }
  return groupReviewRows(rows);
}

/** Hide handled questions. `status` is 'dismissed' (ignore) or 'answered' (a team answer was written). */
export async function resolveReview(messageIds, status, db = prisma) {
  const ids = [...new Set(messageIds)].slice(0, 200);
  const messages = await db.chatMessage.findMany({ where: { id: { in: ids } }, select: { id: true, meta: true } });
  for (const m of messages) {
    const meta = m.meta && typeof m.meta === 'object' && !Array.isArray(m.meta) ? m.meta : {};
    await db.chatMessage.update({ where: { id: m.id }, data: { meta: { ...meta, review: status } } });
  }
  return messages.length;
}
