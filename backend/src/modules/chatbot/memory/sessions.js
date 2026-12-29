import { prisma } from '../../../lib/prisma.js';
import { getChatbotConfig } from '../config.js';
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
  const message = await prisma.chatMessage.create({ data: { sessionId, role, content, sources, meta } });
  await prisma.chatSession.update({ where: { id: sessionId }, data: { lastMessageAt: message.createdAt } });
  return message;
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

export async function deleteSession(anonymousId) {
  const s = await prisma.chatSession.findUnique({ where: { anonymousId } });
  if (!s) return false;
  await prisma.chatSession.delete({ where: { id: s.id } });
  return true;
}
