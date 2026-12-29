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
import { buildMessages } from './generation/generate.js';
import { emptyAnswer, enforceKnownContacts } from './generation/contact.js';
import { cleanReplyText, pagesFor } from './generation/reply.js';
import { STREAM_SYSTEM } from './generation/voice.js';
import { enqueue, QUEUES } from '../jobs/boss.js';
import { prisma } from '../../lib/prisma.js';
import { warmEmbeddings } from './embeddings.js';
import { invokeWithFallback } from './llm.js';
import { sanitizeOutput } from './guardrails.js';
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

router.post(
  '/ask',
  asyncHandler(async (req, res) => {
    try {
      assertRateLimit(clientKey(req));
      const body = chatSchema.parse(req.body);
      const gate = checkInput(body.message);
      if (!gate.ok) {
        return res.status(gate.code === 'BAD_REQUEST' ? 400 : 200).json({
          success: true,
          answer: gate.safeAnswer || gate.reason,
          pages: [],
          suggestedFollowUps: [],
          code: gate.code,
        });
      }

      const page = parsePagePath(body.pagePath);
      const trekSlug = body.trekSlug || page.trekSlug || undefined;
      const session = await getOrCreateSession({
        anonymousId: body.sessionId,
        trekSlug,
      });
      assertRateLimit(`session:${session.id}`);
      const history = await getRecentMessages(session.id);
      const hist = history.map((m) => ({
        role: m.role,
        content: m.content,
        meta: m.meta || {},
      }));

      // Only a first question can share an answer: later ones depend on the conversation ("how long is it?").
      const skipCache =
        hist.length > 0 ||
        /appoint|office visit|book (an? )?(office|visit|call|meeting)|rent|gear/i.test(gate.text);
      const cached = skipCache ? null : getCachedAnswer(gate.text, trekSlug, page.path);

      const result = cached || await askTrekBot({
        question: gate.text,
        k: body.k,
        trekSlug,
        pagePath: page.path,
        history: hist,
        chatSessionId: session.id,
      });
      if (!cached && !skipCache && !result.unavailable && !['appointment', 'rental'].includes(result.agent?.intent)) {
        setCachedAnswer(gate.text, trekSlug, result, page.path);
      }

      await appendMessage(session.id, { role: 'user', content: gate.text });
      await appendMessage(session.id, {
        role: 'assistant',
        content: result.answer,
        sources: result.sources || [],
        // Confidence is kept so weak answers can be listed under Admin > Chatbot > To review.
        meta: {
          ...(result.agent ? { agent: result.agent } : {}),
          ...(result.confidence ? { confidence: result.confidence } : {}),
        },
      });

      // Sources and confidence stay with us (Admin > Chatbot). Travellers get pages worth opening.
      res.json({
        success: true,
        answer: result.answer,
        pages: result.pages || [],
        sessionId: session.anonymousId,
        suggestedFollowUps: travelerFollowUps(result.suggestedFollowUps || []),
        agent: result.agent || undefined,
      });
    } catch (err) {
      return mapError(err, res);
    }
  })
);

router.post(
  '/ask/stream',
  asyncHandler(async (req, res) => {
    try {
      assertRateLimit(clientKey(req));
      const body = chatSchema.parse(req.body);
      const gate = checkInput(body.message);
      const cfg = getChatbotConfig();
      if (!cfg.groqApiKey) {
        throw new ChatbotError(ChatbotErrorCode.LLM_UNAVAILABLE, 'Missing GROQ_API_KEY', 503);
      }

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();

      const send = (event, data) => {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      };

      if (!gate.ok) {
        send('token', { text: gate.safeAnswer || gate.reason });
        send('done', { success: true });
        return res.end();
      }

      const page = parsePagePath(body.pagePath);
      const trekSlug = body.trekSlug || page.trekSlug || undefined;
      const session = await getOrCreateSession({
        anonymousId: body.sessionId,
        trekSlug,
      });
      send('meta', { sessionId: session.anonymousId });

      const history = await getRecentMessages(session.id);
      const retrieval = await retrieve({
        question: gate.text,
        trekSlug,
        page,
        history: history.map((m) => ({ role: m.role, content: m.content })),
      });
      send('pages', { pages: pagesFor((retrieval.chunks || []).slice(0, 1), page) });

      if (retrieval.empty) {
        const msg = await emptyAnswer();
        send('token', { text: msg });
        send('done', { success: true });
        await appendMessage(session.id, { role: 'user', content: gate.text });
        await appendMessage(session.id, { role: 'assistant', content: msg, meta: { confidence: 'low' } });
        return res.end();
      }

      const messages = await buildMessages({
        system: STREAM_SYSTEM,
        question: gate.text,
        chunks: retrieval.chunks,
        page,
        history,
      });

      let full = '';
      await invokeWithFallback(async (llm) => {
        const stream = await llm.stream(messages);
        for await (const chunk of stream) {
          if (req.aborted) break;
          const text =
            typeof chunk?.content === 'string'
              ? chunk.content
              : Array.isArray(chunk?.content)
                ? chunk.content.map((c) => c.text || '').join('')
                : '';
          if (text) {
            full += text;
            send('token', { text });
          }
        }
      }, { reasoningEffort: 'low' });

      full = await enforceKnownContacts(sanitizeOutput(cleanReplyText(full)), retrieval.chunks.map((c) => c.content).join('\n'));
      await appendMessage(session.id, { role: 'user', content: gate.text });
      await appendMessage(session.id, { role: 'assistant', content: full });
      send('done', { success: true });
      res.end();
    } catch (err) {
      if (!res.headersSent) return mapError(err, res);
      res.write(
        `event: error\ndata: ${JSON.stringify({
          code: err.code || 'INTERNAL',
          message: err.message,
        })}\n\n`
      );
      res.end();
    }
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
