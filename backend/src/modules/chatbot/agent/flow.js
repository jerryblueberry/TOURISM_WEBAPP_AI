import { CONTACT_INTENT } from '../generation/contact.js';

/** Guided forms inside the chat. Everything else is a normal question. */
const FLOW_INTENTS = ['appointment', 'rental'];
const FINISHED = ['booked', 'cancelled', 'rescheduled', 'requested', 'empty'];

const QUESTION = /[?？]\s*$|^(what|what's|which|when|where|who|why|how|is|are|do|does|did|can|could|will|would|should|tell me|explain|i want to know)\b/i;
const DETAILS = /@|\d{5,}|\b\d{4}-\d{2}-\d{2}\b/;
const FORM_WORDS = /\b(different|another|change|tomorrow|slots?|earlier|later|items?|catalog|sizes?|pick ?up|return date)\b/i;
const TREK_TOPIC =
  /\b(treks?|trekking|tours?|season|weather|temperature|altitude|permits?|visa|insurance|itinerary|difficult\w*|fit|fitness|guides?|porters?|food|meals?|lodges?|hotels?|everest|annapurna|langtang|manaslu|mustang)\b/i;
const SHARED_WORDS = /\b(time|dates?|days?|cost|price|how much|available|availability|free|stock|book|booking)\b/i;
const SHORT_REPLY = /\d|@|^(yes|yep|yeah|no|ok|okay|sure|please|confirm|continue|cancel|reschedule|first|earliest)\b/i;

const isFlowTurn = (m) => m?.role === 'assistant' && FLOW_INTENTS.includes(m.meta?.agent?.intent);

/** Splits a chat into form turns and ordinary ones, keeping each traveller message with its reply. */
export function splitTurns(history = []) {
  const flow = [];
  const chat = [];
  history.forEach((m, i) => {
    const reply = m.role === 'user' ? history[i + 1] : m;
    (isFlowTurn(reply) ? flow : chat).push(m);
  });
  return { flow, chat };
}

/** The form the traveller opened last, if any. `paused` means they have asked something else since. */
export function currentFlow(history = []) {
  const last = [...history].reverse().find(isFlowTurn);
  if (!last) return null;
  const agent = last.meta.agent;
  return {
    ...agent,
    finished: FINISHED.includes(agent.stage) || Boolean(agent.disabled),
    paused: [...history].reverse().find((m) => m.role === 'assistant') !== last,
  };
}

/** A real question about something else, asked while a form is open ("What is your phone number?"). */
export function isSideQuestion(text) {
  const q = String(text || '').trim();
  if (!QUESTION.test(q) || DETAILS.test(q) || FORM_WORDS.test(q)) return false;
  return CONTACT_INTENT.test(q) || TREK_TOPIC.test(q) || !SHARED_WORDS.test(q);
}

/** Whether this message carries on with the open form. */
export function continuesFlow(flow, text) {
  if (!flow || flow.finished || isSideQuestion(text)) return false;
  if (!flow.paused) return true;
  const q = String(text || '').trim();
  const awaitingName = flow.expecting === 'name' || flow.stage === 'name';
  return SHORT_REPLY.test(q) || FORM_WORDS.test(q) || (awaitingName && q.split(/\s+/).length <= 4);
}

/** Button text that takes the traveller back to an unfinished form. */
export function resumeLabel(flow) {
  if (!flow || flow.finished || flow.mode === 'manage') return null;
  return flow.intent === 'rental' ? 'Continue my gear rental' : 'Continue booking my office visit';
}
