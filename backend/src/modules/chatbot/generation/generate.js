import { splitTurns } from '../agent/flow.js';
import { invokeWithFallback } from '../llm.js';
import { wrapUntrustedContext, sanitizeOutput } from '../guardrails.js';
import { getChatbotSettings } from '../settings.js';
import { ChatbotError } from '../errors.js';
import { CONTACT_INTENT, busyAnswer, contactContext, contactLines, emptyAnswer, enforceKnownContacts } from './contact.js';
import { ASSISTANT_VOICE, STRUCTURED_REPLY_HINT } from './voice.js';
import { travelerFollowUps } from './followUps.js';
import { pageFollowUps, pageHint } from './pageContext.js';
import { suggest } from './suggestions.js';
import { completeItinerary, dropUnsupported } from './verify.js';
import { cleanReplyText, keepKnownLinks, pagesFor, parseReply, replyFormat } from './reply.js';

const SYSTEM = `${ASSISTANT_VOICE}

${STRUCTURED_REPLY_HINT}`;

/** What the answer was based on. For the team only: travellers see `pages`. */
function mapSources(chunks) {
  const seen = new Set();
  const out = [];
  for (const c of chunks) {
    const key = c.slug || c.id;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      id: c.id,
      title: c.title,
      slug: c.slug,
      entityType: c.entityType,
      href: c.metadata?.href || (c.slug ? `/${c.slug}` : null),
    });
  }
  return out;
}

/** The last few turns, so "how long is it?" is understood. Booking turns hold personal details and are left out. */
function recentTurns(history = []) {
  return splitTurns(history)
    .chat.filter((m) => ['user', 'assistant', 'team'].includes(m.role))
    .slice(-4)
    .map((m) => ({ role: m.role === 'team' ? 'assistant' : m.role, content: cleanReplyText(m.content).slice(0, 500) }))
    .filter((m) => m.content);
}

async function buildMessages({ question, chunks = [], page, history }) {
  const { notes } = await getChatbotSettings();
  const hint = pageHint(page);
  const context = [
    wrapUntrustedContext(chunks) + (await contactContext()),
    notes && `TEAM NOTES (written by our staff, always correct)\n${notes}`,
    hint,
  ].filter(Boolean);
  return [
    { role: 'system', content: `${SYSTEM}\n\nCONTEXT:\n${context.join('\n\n')}` },
    ...recentTurns(history),
    { role: 'user', content: question },
  ];
}

async function askModel(messages) {
  return invokeWithFallback(async (llm) => {
    let res;
    try {
      res = await llm.invoke(messages, { response_format: replyFormat(llm.model) });
    } catch (err) {
      // A model that does not support this format still gets to answer; parseReply cleans up its text.
      if ((err?.status || err?.response?.status) !== 400) throw err;
      res = await llm.invoke(messages);
    }
    return typeof res.content === 'string' ? res.content : (res.content || []).map((c) => c.text || '').join('');
  }, { reasoningEffort: 'low' });
}

/** Honest reply when we do not have the detail: one sentence, how to reach us, and questions we can answer. */
async function notCovered({ sentence, asked, chunks }) {
  const { contact } = await getChatbotSettings();
  const { questions, pages } = await suggest({ asked, chunks });
  const hasContact = contact.email && sentence?.includes(contact.email);
  const answer = !sentence ? await emptyAnswer() : hasContact ? sentence : `${sentence}\n\n${contactLines(contact, ['phone', 'whatsapp', 'email']).join('\n')}`;
  return { answer, sources: mapSources(chunks).slice(0, 6), pages, status: 'not_covered', confidence: 'low', suggestedFollowUps: travelerFollowUps(questions) };
}

/** `asked` is what understand() made of the question; `facts` are the live details of the treks it names. */
export async function generateAnswer({ question, asked, facts = [], chunks = [], empty, page, history }) {
  const notes = empty ? [] : chunks;
  const settings = await getChatbotSettings();

  let raw;
  try {
    raw = await askModel(await buildMessages({ question, chunks: notes, page, history }));
  } catch (err) {
    if (err instanceof ChatbotError) throw err;
    console.error('[chatbot] no answer from the AI service:', err.message);
    return { answer: await busyAnswer(), sources: [], pages: [], suggestedFollowUps: [], unavailable: true };
  }

  const reply = parseReply(raw);
  const known = [settings.notes, ...notes.map((c) => c.content)].join('\n');

  if (reply.status === 'unrelated' && !asked?.topic && !asked?.places?.length) {
    const { questions } = await suggest();
    const answer = await enforceKnownContacts(sanitizeOutput(reply.answer), known);
    return { answer, sources: [], pages: [], status: 'unrelated', confidence: 'high', suggestedFollowUps: travelerFollowUps(questions) };
  }

  let { answer, confidence } = reply;
  // With nothing found, only our contact details and team notes can back up an answer.
  if (!notes.length && !settings.notes && !CONTACT_INTENT.test(question)) return notCovered({ asked, chunks: [] });
  const isItinerary = asked?.topic === 'itinerary' && facts.length === 1;
  if (isItinerary) {
    const checked = completeItinerary(answer, facts, asked.days);
    if (!checked.complete && confidence === 'high') confidence = 'medium';
    answer = checked.answer;
  } else if (!answer || reply.status === 'not_covered') {
    const sentence = answer && (await enforceKnownContacts(sanitizeOutput(dropUnsupported(answer, known).answer), known));
    return notCovered({ sentence, asked, chunks: notes });
  }

  // Numbers the traveller mentioned may be repeated back to them.
  const basis = [known, question, ...recentTurns(history).filter((m) => m.role === 'user').map((m) => m.content)].join('\n');
  const checked = dropUnsupported(answer, basis);
  if (checked.dropped) {
    console.warn('[chatbot] removed facts that are not in our content');
    if (!checked.answer) return notCovered({ asked, chunks: notes });
    answer = checked.answer;
    confidence = 'low';
  }

  const picked = (reply.usedSources || []).map((n) => notes[n - 1]).filter(Boolean);
  const pages = confidence === 'low' ? [] : pagesFor(isItinerary || !reply.usedSources ? notes.slice(0, 1) : picked, page);
  answer = await enforceKnownContacts(sanitizeOutput(answer), known);

  return {
    answer: keepKnownLinks(answer, notes.length ? pagesFor(notes, null) : []),
    sources: mapSources(picked.length ? picked : notes).slice(0, 6),
    pages,
    status: 'answered',
    confidence,
    suggestedFollowUps: travelerFollowUps(reply.suggestedFollowUps, pageFollowUps(page)),
  };
}
