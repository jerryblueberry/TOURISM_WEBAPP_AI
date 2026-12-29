import { Router } from 'express';
import { z } from 'zod';
import { KNOWLEDGE_SOURCE_IDS } from '@tourism/shared';
import { asyncHandler } from '../../lib/errors.js';
import { requireAuth } from '../../middleware/auth.js';
import { askTrekBot } from './rag.js';
import { retrieve } from './retrieval/retriever.js';
import { ChatbotError } from './errors.js';
import { ingestKnowledge } from './ingest.js';
import { createEntry, deleteEntry, listEntries, updateEntry } from './knowledge/entries.js';
import { getKnowledgeOverview } from './knowledge/overview.js';
import { listReviewQuestions, resolveReview } from './knowledge/review.js';
import { autoLearner } from './autoLearn.js';
import { clearAnswerCache } from './cache.js';
import { getChatbotSettings, saveChatbotSettings } from './settings.js';

/** Admin > Chatbot: what the assistant knows, the team's own answers, and what to teach it next. */
const router = Router();
router.use(requireAuth);

router.get(
  '/knowledge/overview',
  asyncHandler(async (req, res) => {
    res.json({ success: true, ...(await getKnowledgeOverview()), learning: { pending: autoLearner.pending(), running: autoLearner.isRunning() } });
  })
);

router.get(
  '/knowledge/answers',
  asyncHandler(async (req, res) => {
    res.json({ success: true, answers: await listEntries() });
  })
);

router.post(
  '/knowledge/answers',
  asyncHandler(async (req, res) => {
    const { resolves, ...body } = req.body || {};
    const answer = await createEntry(body);
    // Writing an answer for a flagged question clears it from "To review".
    if (Array.isArray(resolves) && resolves.length) await resolveReview(resolves.map(String), 'answered');
    res.status(201).json({ success: true, answer });
  })
);

router.patch(
  '/knowledge/answers/:id',
  asyncHandler(async (req, res) => {
    res.json({ success: true, answer: await updateEntry(req.params.id, req.body || {}) });
  })
);

router.delete(
  '/knowledge/answers/:id',
  asyncHandler(async (req, res) => {
    await deleteEntry(req.params.id);
    res.json({ success: true });
  })
);

router.post(
  '/knowledge/sync',
  asyncHandler(async (req, res) => {
    const body = z.object({ types: z.array(z.enum([...KNOWLEDGE_SOURCE_IDS, 'custom'])).optional() }).parse(req.body || {});
    const result = await ingestKnowledge({ entityTypes: body.types });
    res.json({ success: true, ...result });
  })
);

/** Contact details the assistant gives out, and notes it keeps in mind for every answer. */
router.get(
  '/settings',
  asyncHandler(async (req, res) => {
    res.json({ success: true, settings: await getChatbotSettings({ fresh: true }) });
  })
);

router.put(
  '/settings',
  asyncHandler(async (req, res) => {
    const settings = await saveChatbotSettings(req.body || {});
    clearAnswerCache();
    res.json({ success: true, settings });
    ingestKnowledge({ entityTypes: ['company'] }).catch((err) => console.error('[chatbot] could not re-read company details', err.message));
  })
);

router.get(
  '/review',
  asyncHandler(async (req, res) => {
    res.json({ success: true, items: await listReviewQuestions() });
  })
);

router.post(
  '/review/resolve',
  asyncHandler(async (req, res) => {
    const body = z
      .object({ messageIds: z.array(z.string()).min(1).max(200), status: z.enum(['dismissed', 'answered']) })
      .parse(req.body || {});
    res.json({ success: true, updated: await resolveReview(body.messageIds, body.status) });
  })
);

/** Ask the real assistant a question without saving a conversation. */
router.post(
  '/test',
  asyncHandler(async (req, res) => {
    const body = z.object({ question: z.string().trim().min(2).max(500) }).parse(req.body || {});
    try {
      const [result, retrieval] = await Promise.all([
        askTrekBot({ question: body.question }),
        retrieve({ question: body.question }).catch(() => null),
      ]);
      res.json({
        success: true,
        answer: result.answer,
        confidence: result.confidence || null,
        pages: result.pages || [],
        suggestedFollowUps: result.suggestedFollowUps || [],
        bookingFlow: result.agent?.intent || null,
        matches: (retrieval?.chunks || []).slice(0, 5).map((c) => ({
          id: c.id,
          title: c.title,
          entityType: c.entityType,
          section: c.metadata?.section || null,
          // the first line is the label added for the model ("blog: Title | Section: ...")
          excerpt: String(c.content || '').split('\n').slice(1).join(' ').replace(/\s+/g, ' ').slice(0, 220),
          score: Number((c.score ?? c.rrfScore ?? 0).toFixed(3)),
        })),
        foundNothing: Boolean(retrieval?.empty),
      });
    } catch (err) {
      if (err instanceof ChatbotError) return res.status(err.status).json({ success: false, code: err.code, message: err.message });
      throw err;
    }
  })
);

export default router;
