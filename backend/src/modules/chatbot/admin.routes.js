import { Router } from 'express';
import { z } from 'zod';
import { KNOWLEDGE_SOURCE_IDS } from '@tourism/shared';
import { asyncHandler } from '../../lib/errors.js';
import { requireAuth } from '../../middleware/auth.js';
import { askTrekBot } from './rag.js';
import { ChatbotError } from './errors.js';
import { ingestKnowledge } from './ingest.js';
import { createEntry, deleteEntry, listEntries, updateEntry } from './knowledge/entries.js';
import { getKnowledgeOverview } from './knowledge/overview.js';
import { listReviewQuestions, resolveReview } from './knowledge/review.js';
import { autoLearner } from './autoLearn.js';
import { clearAnswerCache } from './cache.js';
import { getChatbotSettings, saveChatbotSettings } from './settings.js';

/** Admin > Chatbot: what the assistant knows, the team's own answers, and what to teach it next. */
import { pendingChanges } from './ingest/pipeline.js';
import { itineraryGaps } from './knowledge/checks.js';
import { getVectorStore } from './stores/index.js';
import { CONVERSATION_FILTERS, getConversation, handBack, listConversations, replyAsTeam, takeOver, waitingCount } from './team/teamChat.js';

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

/** Pages that differ from what the assistant knows, by name. */
router.get(
  '/knowledge/changes',
  asyncHandler(async (req, res) => {
    res.json({ success: true, changes: await pendingChanges() });
  })
);

/** Every page the assistant has read, and exactly what it learned from one of them. */
router.get(
  '/knowledge/pages',
  asyncHandler(async (req, res) => {
    const pages = (await getVectorStore().pages(KNOWLEDGE_SOURCE_IDS)).map(({ hashes, ...p }) => ({ ...p, pieces: hashes.length }));
    res.json({ success: true, pages });
  })
);

const pageRef = z.object({ type: z.enum(KNOWLEDGE_SOURCE_IDS), id: z.string().min(1).max(200) });

router.get(
  '/knowledge/page',
  asyncHandler(async (req, res) => {
    const { type, id } = pageRef.parse(req.query);
    const chunks = await getVectorStore().pageChunks(type, id);
    // The first line is the label added for the model.
    res.json({ success: true, pieces: chunks.map((c) => ({ id: c.id, section: c.metadata?.section || null, text: c.content.split('\n').slice(1).join('\n') })) });
  })
);

router.post(
  '/knowledge/page/sync',
  asyncHandler(async (req, res) => {
    const { type, id } = pageRef.parse(req.body || {});
    res.json({ success: true, ...(await ingestKnowledge({ entityTypes: [type], entityId: id })) });
  })
);

/** Things missing on the website itself, which no training can fix. */
router.get(
  '/gaps',
  asyncHandler(async (req, res) => {
    res.json({ success: true, itineraries: await itineraryGaps() });
  })
);

/* ---------- Conversations ---------- */

router.get(
  '/conversations/waiting-count',
  asyncHandler(async (req, res) => {
    res.json({ success: true, count: await waitingCount() });
  })
);

router.get(
  '/conversations',
  asyncHandler(async (req, res) => {
    const query = z
      .object({ filter: z.enum(CONVERSATION_FILTERS).optional(), q: z.string().max(200).optional(), page: z.coerce.number().int().min(1).optional() })
      .parse(req.query);
    res.json({ success: true, ...(await listConversations(query)) });
  })
);

router.get(
  '/conversations/:id',
  asyncHandler(async (req, res) => {
    res.json({ success: true, conversation: await getConversation(req.params.id) });
  })
);

router.post(
  '/conversations/:id/take-over',
  asyncHandler(async (req, res) => {
    await takeOver(req.params.id, req.admin);
    res.json({ success: true });
  })
);

router.post(
  '/conversations/:id/reply',
  asyncHandler(async (req, res) => {
    const { message } = z.object({ message: z.string().trim().min(1).max(3000) }).parse(req.body || {});
    await replyAsTeam(req.params.id, message, req.admin);
    res.status(201).json({ success: true });
  })
);

router.post(
  '/conversations/:id/hand-back',
  asyncHandler(async (req, res) => {
    await handBack(req.params.id);
    res.json({ success: true });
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
    const body = z.object({ question: z.string().trim().min(2).max(500), pagePath: z.string().max(300).optional() }).parse(req.body || {});
    try {
      const result = await askTrekBot({ question: body.question, pagePath: body.pagePath, debug: true });
      const chunks = result.debug?.chunks || [];
      res.json({
        success: true,
        answer: result.answer,
        confidence: result.confidence || null,
        status: result.status || null,
        choices: result.choices || [],
        pages: result.pages || [],
        suggestedFollowUps: result.suggestedFollowUps || [],
        bookingFlow: result.agent?.intent || null,
        matches: chunks.slice(0, 5).map((c) => ({
          id: c.id,
          title: c.title,
          entityType: c.entityType,
          section: c.metadata?.section || null,
          // the first line is the label added for the model ("blog: Title | Section: ...")
          excerpt: String(c.content || '').split('\n').slice(1).join(' ').replace(/\s+/g, ' ').slice(0, 220),
          score: Number((c.score ?? c.rrfScore ?? 0).toFixed(3)),
        })),
        foundNothing: Boolean(result.debug?.chunks) && !chunks.length,
      });
    } catch (err) {
      if (err instanceof ChatbotError) return res.status(err.status).json({ success: false, code: err.code, message: err.message });
      throw err;
    }
  })
);

export default router;
