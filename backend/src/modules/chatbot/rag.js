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
import { continuesFlow, currentFlow, resumeLabel, splitTurns } from './agent/flow.js';
import { buildSmalltalkReply, looksLikeSmalltalk } from './generation/smalltalk.js';
import { parsePagePath } from './generation/pageContext.js';
import { clarifyAnswer, understand } from './retrieval/understand.js';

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

  // An open form (office visit, gear rental) takes its own replies; other questions are answered as usual.
  const flow = currentFlow(history);
  const { flow: flowHistory, chat } = splitTurns(history);
  const continues = continuesFlow(flow, question);

  if (looksLikeAppointment(question) || (continues && flow.intent === 'appointment')) {
    return handleAppointmentTurn({
      question,
      history: flowHistory,
      chatSessionId,
      priorDraft: { ...mergeDraftFromHistory(flowHistory), ...(flow?.draft || {}) },
    });
  }

  if (looksLikeRental(question) || (continues && flow.intent === 'rental')) {
    const draft = mergeRentalDraftFromHistory(flowHistory);
    const { name, email, phone } = draft;
    return handleRentalTurn({
      question,
      history: flow?.finished ? [] : flowHistory,
      chatSessionId,
      // A new rental after a finished one keeps the contact details and starts with an empty basket.
      priorDraft: flow?.finished ? { name, email, phone } : { ...draft, ...(flow?.draft || {}), stage: flow?.stage || draft.stage },
    });
  }

  const resume = resumeLabel(flow);
  const withResume = (result) =>
    resume ? { ...result, suggestedFollowUps: [resume, ...(result.suggestedFollowUps || [])].slice(0, 3) } : result;

  const asked = await understand({ question, history: chat, page, trekSlug: slug });
  if (asked.clarify) {
    const { topic, question: about, options } = asked.clarify;
    // Kept on the message, so the traveller's reply is joined to the question it answers.
    return withResume({ answer: clarifyAnswer(asked.clarify), sources: [], pages: [], suggestedFollowUps: [], choices: options, clarify: { topic, question: about } });
  }

  if (cfg.mode === 'agent') {
    const result = await runAgent({ question: asked.question, asked, trekSlug: slug, page, history, chatSessionId });
    if (!debug) delete result.debug;
    return withResume(result);
  }

  const retrieval = await retrieve({ question: asked.question, asked, trekSlug: slug, k: k || cfg.topK, history: chat, page });
  const generated = await generateAnswer({
    question: asked.question,
    asked,
    facts: retrieval.facts,
    chunks: retrieval.chunks,
    empty: retrieval.empty,
    page,
    history,
  });

  return withResume({
    ...generated,
    ...(debug ? { debug: { ...retrieval.debug, asked, chunks: retrieval.chunks } } : {}),
  });
}
