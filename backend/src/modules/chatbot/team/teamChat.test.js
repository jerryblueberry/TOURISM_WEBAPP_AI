import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ session: null, messages: [], n: 0 }));

vi.mock('../memory/sessions.js', () => ({
  getOrCreateSession: vi.fn(async () => ({ ...state.session })),
  appendMessage: vi.fn(async (sessionId, m) => {
    state.n += 1;
    const row = { id: `m${state.n}`, sessionId, createdAt: new Date(), meta: null, ...m };
    state.messages.push(row);
    return row;
  }),
}));
vi.mock('../settings.js', () => ({ getChatbotSettings: vi.fn(async () => ({ contact: { email: 'team@example.com' } })) }));
vi.mock('../../jobs/boss.js', () => ({ enqueue: vi.fn(), QUEUES: { SEND_EMAIL: 'send', CHAT_REPLY_EMAIL: 'reply' } }));

const { emailUnseenReplies, handBack, replyAsTeam, requestTeam, takeOver, visitorThread } = await import('./teamChat.js');

const db = {
  companySettings: { findUnique: async () => ({ name: 'Yatra Himalaya', branding: {} }) },
  chatSession: {
    findUnique: async () => (state.session ? { ...state.session } : null),
    update: async ({ data }) => ({ ...(state.session = { ...state.session, ...data }) }),
  },
  chatMessage: {
    count: vi.fn(async () => 0),
    findMany: async ({ where }) => state.messages.filter((m) => (!where.role || m.role === where.role) && (!where.createdAt || m.createdAt > where.createdAt.gt)),
  },
};
const queue = vi.fn(async () => {});
const input = { sessionId: 'anon', name: 'Maya Rai', email: 'maya@example.com', message: 'Can I join the October group with my father?' };
const asha = { name: 'Asha Gurung' };
const roles = () => state.messages.map((m) => m.role);

beforeEach(() => {
  state.session = { id: 's1', anonymousId: 'anon', status: 'BOT', unread: false, visitorSeenAt: null, repliesEmailedAt: null };
  state.messages = [];
  queue.mockClear();
  db.chatMessage.count.mockImplementation(async () => 0);
});

describe('asking for the team', () => {
  it('stores the message, tells the visitor and alerts the team once', async () => {
    const out = await requestTeam(input, { ip: '1.2.3.4', db, queue });
    expect(out.status).toBe('WAITING');
    expect(roles()).toEqual(['user', 'notice']);
    expect(state.session).toMatchObject({ unread: true, visitorEmail: 'maya@example.com' });
    expect(queue).toHaveBeenCalledWith('send', expect.objectContaining({ to: 'team@example.com' }));
    await requestTeam({ ...input, message: 'One more thing about the dates.' }, { ip: '1.2.3.4', db, queue });
    expect(queue).toHaveBeenCalledTimes(1);
  });

  it('ignores bots and stops someone who sends too many', async () => {
    await requestTeam({ ...input, website: 'http://spam.example' }, { db, queue });
    expect(state.messages).toEqual([]);
    db.chatMessage.count.mockImplementation(async () => 999);
    await expect(requestTeam(input, { ip: '1.2.3.4', db, queue })).rejects.toMatchObject({ status: 429 });
  });
});

describe('replying', () => {
  it('takes over, answers and hands back', async () => {
    await requestTeam(input, { db, queue });
    await replyAsTeam('s1', 'Yes, you both can.', asha, { db, queue });
    expect(state.session).toMatchObject({ status: 'TEAM', unread: false });
    expect(roles()).toEqual(['user', 'notice', 'notice', 'team']);
    await takeOver('s1', asha, db);
    expect(state.messages).toHaveLength(4);
    await handBack('s1', db);
    expect(state.session.status).toBe('BOT');
  });

  it('shows the visitor only what they may see', async () => {
    await replyAsTeam('s1', 'Hello!', asha, { db, queue });
    state.messages.push({ id: 'x', role: 'user', content: 'Hi', createdAt: new Date(), meta: { teamRequest: { ipHash: 'secret', email: 'maya@example.com' } } });
    const thread = await visitorThread('anon', { db });
    expect(thread.teamName).toBe('Asha');
    expect(JSON.stringify(thread)).not.toContain('secret');
    expect(JSON.stringify(thread)).not.toContain('Gurung');
  });

  it('emails replies only when the visitor has not seen them, and only once', async () => {
    const mail = vi.fn(async () => {});
    await requestTeam(input, { db, queue });
    state.session.visitorSeenAt = new Date(Date.now() - 60_000);
    await replyAsTeam('s1', 'Yes, you both can.', asha, { db, queue });
    expect(await emailUnseenReplies({ sessionId: 's1' }, { db, mail })).toBe(1);
    expect(await emailUnseenReplies({ sessionId: 's1' }, { db, mail })).toBe(0);
    expect(mail).toHaveBeenCalledTimes(1);
    expect(mail.mock.calls[0][0].to).toBe('maya@example.com');

    await replyAsTeam('s1', 'See you soon.', asha, { db, queue });
    state.session.visitorSeenAt = new Date(Date.now() + 1000);
    expect(await emailUnseenReplies({ sessionId: 's1' }, { db, mail })).toBe(0);
  });
});
