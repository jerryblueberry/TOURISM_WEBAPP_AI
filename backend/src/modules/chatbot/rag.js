import { getChatbotConfig } from './config.js';
import { retrieve } from './retrieval/retriever.js';
import { generateAnswer } from './generation/generate.js';
import { runAgent } from './agent/graph.js';
import { ChatbotError, ChatbotErrorCode } from './errors.js';
import { getVectorStore } from './stores/index.js';
import {
  handleAppointmentTurn,
  looksLikeAppointment,
  mergeDraftFromHistory,
} from './agent/appointmentFlow.js';
import {
  handleRentalTurn,
  looksLikeRental,
  mergeRentalDraftFromHistory,
} from './agent/rentalFlow.js';
import { buildSmalltalkReply, looksLikeSmalltalk } from './generation/smalltalk.js';
import { parsePagePath } from './generation/pageContext.js';

/**
 * Public ask entry — RAG or agent mode from config.
 * Appointment booking works in both modes (guided tool flow).
 */
export async function askTrekBot({
  question,
  k,
  trekSlug,
  pagePath,
  history = [],
  debug = false,
  chatSessionId,
} = {}) {
  const cfg = getChatbotConfig();
  const page = parsePagePath(pagePath);
  const slug = trekSlug || page.trekSlug || undefined;
  if (!cfg.groqApiKey) {
    throw new ChatbotError(ChatbotErrorCode.LLM_UNAVAILABLE, 'Chatbot is not configured (missing GROQ_API_KEY)', 503);
  }

  // Greetings before index/RAG — "hi" must not hit empty-context inquiry fallback
  if (looksLikeSmalltalk(question)) {
    return buildSmalltalkReply(question, page);
  }

  const stats = await getVectorStore().stats();
  if (!stats.total) {
    throw new ChatbotError(ChatbotErrorCode.INDEX_EMPTY, 'Knowledge index is empty. Run chatbot:ingest.', 503);
  }

  const priorDraft = mergeDraftFromHistory(history);
  const last = [...history].reverse().find((m) => m.role === 'assistant');
  const inAppointment =
    looksLikeAppointment(question) || last?.meta?.agent?.intent === 'appointment';

  if (inAppointment) {
    const result = await handleAppointmentTurn({
      question,
      history,
      chatSessionId,
      priorDraft: { ...priorDraft, ...(last?.meta?.agent?.draft || {}) },
    });
    if (!debug) delete result.debug;
    return result;
  }

  const rentalDraft = mergeRentalDraftFromHistory(history);
  const inRental = looksLikeRental(question) || last?.meta?.agent?.intent === 'rental';
  if (inRental) {
    const result = await handleRentalTurn({
      question,
      history,
      chatSessionId,
      priorDraft: {
        ...rentalDraft,
        ...(last?.meta?.agent?.draft || {}),
        stage: last?.meta?.agent?.stage || rentalDraft.stage,
      },
    });
    if (!debug) delete result.debug;
    return result;
  }

  if (cfg.mode === 'agent') {
    const result = await runAgent({ question, trekSlug: slug, page, history, chatSessionId });
    if (!debug) delete result.debug;
    return result;
  }

  const retrieval = await retrieve({ question, trekSlug: slug, k: k || cfg.topK, history, page });
  const generated = await generateAnswer({
    question,
    chunks: retrieval.chunks,
    empty: retrieval.empty,
    page,
  });

  return {
    ...generated,
    ...(debug ? { debug: retrieval.debug } : {}),
  };
}
