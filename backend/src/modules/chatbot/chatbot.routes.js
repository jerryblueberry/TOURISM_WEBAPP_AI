import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, AppError } from '../../lib/errors.js';
import { optionalAuth, requireAuth } from '../../middleware/auth.js';
import { askTrekBot } from './rag.js';
import { ingestKnowledge } from './ingest.js';
import { getChatbotConfig } from './config.js';
import { getVectorStore } from './stores/index.js';
import { checkInput } from './guardrails.js';
import { assertRateLimit } from './rateLimit.js';
import { getCachedAnswer, setCachedAnswer } from './cache.js';
import { ChatbotError, ChatbotErrorCode } from './errors.js';
import {
  getOrCreateSession,
  appendMessage,
  getRecentMessages,
  deleteSession,
} from './memory/sessions.js';
import { retrieve } from './retrieval/retriever.js';
import { travelerFollowUps } from './generation/followUps.js';
import { parsePagePath } from './generation/pageContext.js';
import { suggest } from './generation/suggestions.js';
import { chatState, messageForTeam, requestTeam, visitorThread, withTeam } from './team/teamChat.js';
import { createRateLimiter } from '../../middleware/rateLimit.js';
import { enqueue, QUEUES } from '../jobs/boss.js';
import { prisma } from '../../lib/prisma.js';
import { warmEmbeddings } from './embeddings.js';
import adminRoutes from './admin.routes.js';

const router = Router();

router.use('/admin', adminRoutes);

const chatSchema = z.object({
  message: z.string().min(1).max(2000),
  k: z.coerce.number().int().min(1).max(8).optional(),
  trekSlug: z.string().max(200).optional(),
  pagePath: z.string().max(300).optional(),
  sessionId: z.string().max(100).optional(),
});

function clientKey(req) {
  return req.ip || req.headers['x-forwarded-for'] || 'anon';
}

function mapError(err, res) {
  if (err instanceof ChatbotError) {
    return res.status(err.status).json({ success: false, code: err.code, message: err.message });
  }
  if (err instanceof z.ZodError) {
    return res.status(400).json({
      success: false,
      code: ChatbotErrorCode.BAD_REQUEST,
      message: err.errors?.[0]?.message || 'Invalid request',
    });
  }
  console.error('[chatbot]', err.message);
  return res.status(500).json({
    success: false,
    code: ChatbotErrorCode.INTERNAL,
    message: 'Chatbot error',
  });
}

router.get(
  '/status',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const cfg = getChatbotConfig();
    let stats = { total: 0, byEntityType: {} };
    try {
      stats = await getVectorStore().stats();
    } catch {
      /* index may not exist yet */
    }
    // Which models and stores we use is for signed-in admins only.
    if (!req.admin) return res.json({ success: true, groqConfigured: Boolean(cfg.groqApiKey), index: { total: stats.total } });
    res.json({
      success: true,
      groqConfigured: Boolean(cfg.groqApiKey),
      model: cfg.groqModel,
      fallbackModel: cfg.groqFallbackModel,
      embeddingModel: cfg.embeddingModel,
      mode: cfg.mode,
      rerank: cfg.rerank,
      vectorBackend: cfg.vectorBackend,
      vectorDir: cfg.vectorDir,
      index: stats,
      rateLimitPerMin: cfg.rateLimitPerMin,
    });
  })
);

function teamPayload(session, message) {
  return { success: true, answer: null, sessionId: session.anonymousId, ids: [message.id], at: message.createdAt, team: chatState(session) };
}

/** Answers one message and saves the turn. Shared by /ask and /ask/stream. */
async function answerMessage(req) {
  assertRateLimit(clientKey(req));
  const body = chatSchema.parse(req.body);
  const gate = checkInput(body.message);
  if (!gate.ok) {
    const { questions } = await suggest();
    return {
      status: gate.code === 'BAD_REQUEST' ? 400 : 200,
      payload: { success: true, answer: gate.safeAnswer || gate.reason, pages: [], suggestedFollowUps: gate.safeAnswer ? questions : [], code: gate.code },
    };
  }

  const page = parsePagePath(body.pagePath);
  const trekSlug = body.trekSlug || page.trekSlug || undefined;
  const session = await getOrCreateSession({ anonymousId: body.sessionId, trekSlug });
  assertRateLimit(`session:${session.id}`);
  // While the team is replying, the message goes to them and the assistant stays silent.
  if (withTeam(session)) return { status: 200, payload: teamPayload(session, await messageForTeam(session, gate.text)) };
  const hist = (await getRecentMessages(session.id)).map((m) => ({ role: m.role, content: m.content, meta: m.meta || {} }));

  // Only a first question can share an answer: later ones depend on the conversation ("how long is it?").
  const skipCache = hist.length > 0 || /appoint|office visit|book (an? )?(office|visit|call|meeting)|rent|gear/i.test(gate.text);
  const cached = skipCache ? null : getCachedAnswer(gate.text, trekSlug, page.path);
  const result = cached || (await askTrekBot({ question: gate.text, k: body.k, trekSlug, pagePath: page.path, history: hist, chatSessionId: session.id }));
  if (!cached && !skipCache && !result.unavailable && !['appointment', 'rental'].includes(result.agent?.intent)) {
    setCachedAnswer(gate.text, trekSlug, result, page.path);
  }

  // Someone may have taken over while the answer was being written. Theirs is the one to show.
  const now = await getOrCreateSession({ anonymousId: session.anonymousId });
  if (withTeam(now)) return { status: 200, payload: teamPayload(now, await messageForTeam(now, gate.text)) };

  const asked = await appendMessage(session.id, { role: 'user', content: gate.text });
  const replied = await appendMessage(session.id, {
    role: 'assistant',
    content: result.answer,
    sources: result.sources || [],
    // Confidence is kept so weak answers can be listed under Admin > Chatbot > To review.
    meta: {
      ...(result.agent ? { agent: result.agent } : {}),
      ...(result.confidence ? { confidence: result.confidence } : {}),
      ...(result.status ? { status: result.status } : {}),
      ...(result.clarify ? { clarify: result.clarify } : {}),
      // For showing the chat again after a reload.
      ...(result.pages?.length ? { pages: result.pages } : {}),
      ...(result.choices ? { choices: result.choices } : {}),
    },
  });

  // Sources and confidence stay with us (Admin > Chatbot). Travellers get pages worth opening.
  return {
    status: 200,
    payload: {
      success: true,
      answer: result.answer,
      pages: result.pages || [],
      sessionId: session.anonymousId,
      suggestedFollowUps: travelerFollowUps(result.suggestedFollowUps || []),
      choices: result.choices || undefined,
      agent: result.agent || undefined,
      ids: [asked.id, replied.id],
      at: replied.createdAt,
      team: chatState(now),
    },
  };
}

router.post(
  '/ask',
  asyncHandler(async (req, res) => {
    try {
      const { status, payload } = await answerMessage(req);
      res.status(status).json(payload);
    } catch (err) {
      return mapError(err, res);
    }
  })
);

/** The same answer as /ask, sent as server events. It is sent whole, because it is checked before anyone sees it. */
router.post(
  '/ask/stream',
  asyncHandler(async (req, res) => {
    try {
      const { payload } = await answerMessage(req);
      const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      if (payload.sessionId) send('meta', { sessionId: payload.sessionId });
      send('pages', { pages: payload.pages });
      if (payload.answer) send('token', { text: payload.answer });
      send('done', { success: true });
      res.end();
    } catch (err) {
      return mapError(err, res);
    }
  })
);

const teamRequestSchema = z.object({
  sessionId: z.string().max(100).optional(),
  name: z.string().trim().min(2, 'Please enter your name').max(100),
  email: z.string().trim().toLowerCase().email('Please enter a valid email address').max(200),
  message: z.string().trim().min(5, 'Please write a short message').max(2000),
  pagePath: z.string().max(300).optional(),
  website: z.string().max(200).optional(),
  startedAt: z.number().optional(),
});

/** "Talk to our team": puts the chat in front of a person. */
router.post(
  '/team',
  createRateLimiter({ windowMs: 60_000, max: 5, message: 'Too many requests. Please wait a minute and try again.' }),
  asyncHandler(async (req, res) => {
    const parsed = teamRequestSchema.safeParse(req.body);
    if (!parsed.success) throw new AppError(parsed.error.issues[0].message, 400);
    res.json({ success: true, ...(await requestTeam(parsed.data, { ip: req.ip })) });
  })
);

/** The visitor's own chat. The long random session id is the key, so it travels in a header and stays out of access logs. */
router.get(
  '/thread',
  createRateLimiter({ windowMs: 60_000, max: 60 }),
  asyncHandler(async (req, res) => {
    const { after, seen } = z.object({ after: z.coerce.date().optional(), seen: z.enum(['0', '1']).optional() }).parse(req.query);
    res.set('Cache-Control', 'no-store');
    res.json({ success: true, ...(await visitorThread(String(req.get('x-chat-session') || '').slice(0, 100), { after, seen: seen === '1' })) });
  })
);

router.post(
  '/feedback',
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        sessionId: z.string(),
        rating: z.number().int().min(-1).max(1),
        comment: z.string().max(1000).optional(),
        messageId: z.string().optional(),
      })
      .parse(req.body);
    const session = await prisma.chatSession.findUnique({ where: { anonymousId: body.sessionId } });
    if (!session) throw new AppError('Session not found', 404);
    await prisma.chatFeedback.create({
      data: {
        sessionId: session.id,
        rating: body.rating,
        comment: body.comment,
        messageId: body.messageId,
      },
    });
    res.json({ success: true });
  })
);

router.delete(
  '/session/:anonymousId',
  asyncHandler(async (req, res) => {
    await deleteSession(req.params.anonymousId);
    res.json({ success: true });
  })
);

router.post(
  '/ingest',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        full: z.boolean().optional(),
        entityTypes: z.array(z.string()).optional(),
        sync: z.boolean().optional(),
      })
      .parse(req.body || {});

    if (body.sync) {
      const result = await ingestKnowledge({ full: body.full, entityTypes: body.entityTypes });
      return res.json({ success: true, ...result });
    }

    try {
      await enqueue(QUEUES.CHATBOT_INGEST, {
        full: Boolean(body.full),
        entityTypes: body.entityTypes || null,
      });
      res.json({ success: true, queued: true });
    } catch (err) {
      const result = await ingestKnowledge({ full: body.full, entityTypes: body.entityTypes });
      res.json({ success: true, queued: false, ...result });
    }
  })
);

router.post(
  '/playground',
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        query: z.string().min(1),
        trekSlug: z.string().optional(),
      })
      .parse(req.body);
    const result = await retrieve({ question: body.query, trekSlug: body.trekSlug });
    res.json({ success: true, ...result });
  })
);

router.get(
  '/admin/overview',
  requireAuth,
  asyncHandler(async (req, res) => {
    const [feedbackLow, recentSessions, stats] = await Promise.all([
      prisma.chatFeedback.findMany({
        where: { rating: { lte: 0 } },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      prisma.chatSession.findMany({
        orderBy: { updatedAt: 'desc' },
        take: 20,
        include: { messages: { orderBy: { createdAt: 'desc' }, take: 2 } },
      }),
      getVectorStore().stats(),
    ]);
    res.json({ success: true, feedbackLow, recentSessions, index: stats });
  })
);

router.post(
  '/warmup',
  requireAuth,
  asyncHandler(async (req, res) => {
    await warmEmbeddings();
    res.json({ success: true });
  })
);

export default router;
