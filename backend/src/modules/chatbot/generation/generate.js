import { splitTurns } from '../agent/flow.js';
import { invokeWithFallback } from '../llm.js';
import { wrapUntrustedContext, sanitizeOutput } from '../guardrails.js';
import { getChatbotSettings } from '../settings.js';
import { ChatbotError } from '../errors.js';
import { CONTACT_INTENT, busyAnswer, contactContext, emptyAnswer, enforceKnownContacts } from './contact.js';
import { ASSISTANT_VOICE, STRUCTURED_REPLY_HINT } from './voice.js';
import { travelerFollowUps } from './followUps.js';
import { pageFollowUps, pageHint } from './pageContext.js';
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

const DEFAULT_FOLLOW_UPS = [
  'Where is your Kathmandu office?',
  'Which trek is best for beginners?',
  'How do I book with you?',
];

/** The last few turns, so "how long is it?" is understood. Booking turns hold personal details and are left out. */
function recentTurns(history = []) {
  return splitTurns(history)
    .chat.filter((m) => ['user', 'assistant'].includes(m.role))
    .slice(-4)
    .map((m) => ({ role: m.role, content: cleanReplyText(m.content).slice(0, 500) }))
    .filter((m) => m.content);
}

export async function buildMessages({ system = SYSTEM, question, chunks = [], page, history }) {
  const { notes } = await getChatbotSettings();
  const hint = pageHint(page);
  const context = [
    wrapUntrustedContext(chunks) + (await contactContext()),
    notes && `TEAM NOTES (written by our staff, always correct)\n${notes}`,
    hint,
  ].filter(Boolean);
  return [
    { role: 'system', content: `${system}\n\nCONTEXT:\n${context.join('\n\n')}` },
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

export async function generateAnswer({ question, chunks = [], empty, page, history }) {
  const notes = empty ? [] : chunks;
  const settings = await getChatbotSettings();
  const nothingKnown = {
    sources: [],
    pages: [],
    confidence: 'low',
    suggestedFollowUps: travelerFollowUps(pageFollowUps(page), DEFAULT_FOLLOW_UPS),
  };
  // Contact details and team notes are always known, even when the search found nothing.
  if (!notes.length && !settings.notes && !CONTACT_INTENT.test(question)) {
    return { ...nothingKnown, answer: await emptyAnswer() };
  }

  let raw;
  try {
    raw = await askModel(await buildMessages({ question, chunks: notes, page, history }));
  } catch (err) {
    if (err instanceof ChatbotError) throw err;
    console.error('[chatbot] no answer from the AI service:', err.message);
    return { answer: await busyAnswer(), sources: [], pages: [], suggestedFollowUps: [], unavailable: true };
  }

  const reply = parseReply(raw);
  if (!reply.answer) return { ...nothingKnown, answer: await emptyAnswer() };

  const picked = (reply.usedSources || []).map((n) => notes[n - 1]).filter(Boolean);
  const pages = reply.confidence === 'low' ? [] : pagesFor(reply.usedSources ? picked : notes.slice(0, 1), page);
  const known = [settings.notes, ...notes.map((c) => c.content)].join('\n');
  const answer = await enforceKnownContacts(sanitizeOutput(reply.answer), known);

  return {
    answer: keepKnownLinks(answer, notes.length ? pagesFor(notes, null) : []),
    sources: mapSources(picked.length ? picked : notes).slice(0, 6),
    pages,
    confidence: reply.confidence,
    suggestedFollowUps: travelerFollowUps(reply.suggestedFollowUps, pageFollowUps(page)),
  };
}
