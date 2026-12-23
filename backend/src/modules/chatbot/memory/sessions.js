import { prisma } from '../../../lib/prisma.js';
import { getChatbotConfig } from '../config.js';
import { getChatModel } from '../llm.js';
import { createId } from '../utils/id.js';

const TTL_DAYS = 14;

export async function getOrCreateSession({ anonymousId, trekSlug } = {}) {
  const id = anonymousId || createId();
  const expiresAt = new Date(Date.now() + TTL_DAYS * 24 * 60 * 60 * 1000);
  const session = await prisma.chatSession.upsert({
    where: { anonymousId: id },
    create: { anonymousId: id, trekSlug: trekSlug || null, expiresAt },
    update: { expiresAt, ...(trekSlug ? { trekSlug } : {}) },
  });
  return session;
}

export async function appendMessage(sessionId, { role, content, sources = [], meta = {} }) {
  return prisma.chatMessage.create({
    data: { sessionId, role, content, sources, meta },
  });
}

export async function getRecentMessages(sessionId, limit) {
  const cfg = getChatbotConfig();
  const take = limit || cfg.memoryWindow;
  const rows = await prisma.chatMessage.findMany({
    where: { sessionId },
    orderBy: { createdAt: 'desc' },
    take,
  });
  return rows.reverse();
}

export async function maybeSummarize(session) {
  const cfg = getChatbotConfig();
  const count = await prisma.chatMessage.count({ where: { sessionId: session.id } });
  if (count <= cfg.memoryWindow + 2) return session.summary || '';

  const older = await prisma.chatMessage.findMany({
    where: { sessionId: session.id },
    orderBy: { createdAt: 'asc' },
    take: Math.max(0, count - cfg.memoryWindow),
  });
  if (!older.length) return session.summary || '';

  try {
    const llm = getChatModel({ temperature: 0 });
    const res = await llm.invoke([
      {
        role: 'system',
        content: 'Summarize this trek chat history in 3 short bullet points. No PII.',
      },
      {
        role: 'user',
        content: older.map((m) => `${m.role}: ${m.content}`).join('\n'),
      },
    ]);
    const summary = typeof res.content === 'string' ? res.content : String(res.content);
    await prisma.chatSession.update({ where: { id: session.id }, data: { summary } });
    return summary;
  } catch {
    return session.summary || '';
  }
}

export async function deleteSession(anonymousId) {
  const s = await prisma.chatSession.findUnique({ where: { anonymousId } });
  if (!s) return false;
  await prisma.chatSession.delete({ where: { id: s.id } });
  return true;
}
