import { getChatModel } from '../llm.js';
import { retrieve } from '../retrieval/retriever.js';
import { generateAnswer } from '../generation/generate.js';
import { runTool } from './tools.js';
import {
  handleAppointmentTurn,
  looksLikeAppointment,
  looksLikeManageAppointment,
  mergeDraftFromHistory,
} from './appointmentFlow.js';
import {
  handleRentalTurn,
  looksLikeRental,
  mergeRentalDraftFromHistory,
} from './rentalFlow.js';
import { buildSmalltalkReply, looksLikeSmalltalk } from '../generation/smalltalk.js';
import { pageFollowUps } from '../generation/pageContext.js';

const MAX_STEPS = 4;

/**
 * Lightweight LangGraph-style agent loop (StateGraph-compatible shape).
 */
export async function runAgent({ question, trekSlug, page, history = [], chatSessionId } = {}) {
  if (looksLikeSmalltalk(question)) {
    return buildSmalltalkReply(question, page);
  }

  const priorDraft = mergeDraftFromHistory(history);

  // Fast path: book/manage keywords or ongoing appointment draft
  const ongoingAppt =
    priorDraft.name ||
    priorDraft.email ||
    priorDraft.phone ||
    priorDraft.startsAt ||
    priorDraft.stage ||
    priorDraft.mode === 'manage' ||
    priorDraft.selectedAppointmentId;
  if (looksLikeAppointment(question) || (ongoingAppt && priorDraft.intent !== 'done')) {
    const last = [...history].reverse().find((m) => m.role === 'assistant');
    const lastIntent = last?.meta?.agent?.intent;
    if (
      looksLikeAppointment(question) ||
      looksLikeManageAppointment(question) ||
      lastIntent === 'appointment' ||
      priorDraft.startsAt ||
      priorDraft.mode === 'manage'
    ) {
      return handleAppointmentTurn({
        question,
        history,
        chatSessionId,
        priorDraft: { ...priorDraft, ...(last?.meta?.agent?.draft || {}) },
      });
    }
  }

  const lastRental = [...history].reverse().find((m) => m.role === 'assistant');
  if (looksLikeRental(question) || lastRental?.meta?.agent?.intent === 'rental') {
    return handleRentalTurn({
      question,
      history,
      chatSessionId,
      priorDraft: {
        ...mergeRentalDraftFromHistory(history),
        ...(lastRental?.meta?.agent?.draft || {}),
        stage: lastRental?.meta?.agent?.stage || mergeRentalDraftFromHistory(history).stage,
      },
    });
  }

  const llm = getChatModel({ temperature: 0 });
  const classify = await llm.invoke([
    {
      role: 'system',
      content: `Classify intent as one of: faq_rag, trek_lookup, compare, departures, inquiry, appointment, rental, smalltalk, off_topic.
Use appointment for booking, cancelling, or rescheduling an office visit.
Use rental for gear hire / sleeping bag / down jacket / poles.
Return JSON: {"intent":"...","slugA":null,"slugB":null,"month":null}`,
    },
    { role: 'user', content: question },
  ]);
  const raw = typeof classify.content === 'string' ? classify.content : String(classify.content);
  let intent = 'faq_rag';
  let slugA = trekSlug || null;
  let slugB = null;
  let month = null;
  try {
    const m = raw.match(/\{[\s\S]*\}/);
    if (m) {
      const j = JSON.parse(m[0]);
      intent = j.intent || intent;
      slugA = j.slugA || slugA;
      slugB = j.slugB || null;
      month = j.month || null;
    }
  } catch {
    /* keep defaults */
  }

  if (intent === 'appointment') {
    return handleAppointmentTurn({
      question,
      history,
      chatSessionId,
      priorDraft,
    });
  }

  if (intent === 'rental') {
    return handleRentalTurn({
      question,
      history,
      chatSessionId,
      priorDraft: mergeRentalDraftFromHistory(history),
    });
  }

  if (intent === 'smalltalk') {
    return buildSmalltalkReply(question, page);
  }

  if (intent === 'off_topic') {
    return {
      answer: 'I focus on Himalayan treks with Yatra Himalaya. Ask about a trek, season, or booking an office visit.',
      sources: [],
      confidence: 'high',
      suggestedFollowUps: pageFollowUps(page).slice(0, 2),
      agent: { intent, steps: 1 },
    };
  }

  const steps = [];
  let toolContext = '';

  if (intent === 'compare' && slugA && slugB) {
    const cmp = await runTool('compareTreks', { slugA, slugB });
    steps.push({ tool: 'compareTreks', result: cmp });
    toolContext = JSON.stringify(cmp);
  } else if (intent === 'trek_lookup' && slugA) {
    const details = await runTool('getTrekDetails', { slug: slugA });
    steps.push({ tool: 'getTrekDetails', result: details });
    toolContext = JSON.stringify(details);
  } else if (intent === 'departures' && slugA) {
    const deps = await runTool('listDepartures', { slug: slugA, month: month || undefined });
    steps.push({ tool: 'listDepartures', result: deps });
    toolContext = JSON.stringify(deps);
  } else if (intent === 'inquiry') {
    const pending = await runTool('createInquiry', {
      name: 'Chat visitor',
      email: 'visitor@example.com',
      trekSlug: slugA || trekSlug,
      message: question,
      confirmed: false,
    });
    steps.push({ tool: 'createInquiry', result: pending });
    return {
      answer: pending.prompt,
      sources: [],
      confidence: 'medium',
      suggestedFollowUps: ['Yes, please send the inquiry', 'Can I book an office visit instead?'],
      agent: { intent, steps: steps.length, needsConfirmation: true },
    };
  }

  if (steps.length >= MAX_STEPS) {
    /* capped */
  }

  const retrieval = await retrieve({
    question: `${question}\n${toolContext}`,
    trekSlug: slugA || trekSlug,
    history,
    page,
  });
  const generated = await generateAnswer({
    question,
    chunks: retrieval.chunks,
    empty: retrieval.empty,
    page,
  });

  return {
    ...generated,
    debug: retrieval.debug,
    agent: { intent, steps: steps.length, tools: steps.map((s) => s.tool) },
  };
}
