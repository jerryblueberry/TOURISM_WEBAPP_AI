import { getEmbeddings } from '../embeddings.js';
import { CONTACT_INTENT } from '../generation/contact.js';
import { getPlaces, matchPlaces, normalise } from './places.js';
import { TOPICS, TOPIC_WORDS, topicById } from './topics.js';

/**
 * Works out what a traveller means before anything is searched: spelling, topic, and which trek or tour.
 * Runs entirely on our server, so it does not use up the AI allowance.
 */

/** Number of typing slips between two words (added, missing, wrong or swapped letters). */
function slips(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j += 1) d[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

const slipsAllowed = (word) => (word.length >= 9 ? 3 : word.length === 8 ? 2 : 1);
// Correct words that sit close to one of ours.
const REAL_WORDS = new Set('instance instant donation attitude aptitude parking poster reason whether inland island person persons manage different department including include'.split(' '));

/** Fixes misspelled place names and travel words. Everything else is left exactly as typed. */
export function correctSpelling(text, places = []) {
  const known = [...new Set([...places.flatMap((p) => p.names).filter((w) => w.length >= 5), ...TOPIC_WORDS])];
  const knownSet = new Set([...known, ...places.flatMap((p) => p.shared)]);
  return normalise(text)
    .split(' ')
    .map((word) => {
      if (word.length < 5 || !/^[a-z]+$/.test(word) || knownSet.has(word) || REAL_WORDS.has(word)) return word;
      let best = null;
      for (const target of known) {
        if (target[0] !== word[0] || Math.abs(target.length - word.length) > 3) continue;
        const n = slips(word, target);
        // Three slips are only believable when the start of the word is right.
        if (n > slipsAllowed(target) || (n === 3 && target.slice(0, 2) !== word.slice(0, 2))) continue;
        if (!best || n < best.n) best = { n, target };
      }
      return best?.target || word;
    })
    .join(' ');
}

const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
let exampleVectors;

/** The topic whose example questions are closest in meaning, when it is clearly closer than the others. */
async function topicByMeaning(text, places) {
  const names = new Set(places.flatMap((p) => p.names));
  const question = text.split(' ').filter((w) => !names.has(w)).join(' ');
  if (question.split(' ').length < 3) return null;
  const embeddings = getEmbeddings();
  exampleVectors ||= Promise.all(TOPICS.flatMap((t) => t.examples.map(async (e) => ({ id: t.id, vector: await embeddings.embedQuery(normalise(e)) }))));
  let examples;
  try {
    examples = await exampleVectors;
  } catch (err) {
    exampleVectors = undefined;
    throw err;
  }
  const vector = await embeddings.embedQuery(question);
  const best = new Map();
  for (const e of examples) best.set(e.id, Math.max(best.get(e.id) ?? -1, dot(vector, e.vector)));
  const [first, second] = [...best].sort((a, b) => b[1] - a[1]);
  // Set by trying real questions: lower lets in "do you have wifi?", higher misses "what shoes should I bring?".
  return first[1] >= 0.46 && first[1] - second[1] >= 0.07 ? topicById(first[0]) : null;
}

const GENERAL = /\b(which|any|all|treks|tours|trips|recommend\w*|suggest\w*|best for|beginners?|easiest|shortest|longest|popular|compare|do you|you offer|nepal|bhutan|tibet)\b/;
const THIS_TRIP = /\b(this|that|the) (trek|tour|trip|route)\b|^(and |so )?(how|what|when) [a-z ]{0,20}\b(is|does) it\b/;
const COMPARE = /\b(compare|comparison|versus|vs|difference|better|or)\b/;

/** Days a traveller asked for: "day 3", "day 2 and day 4", "first three days". Null means all of them. */
export function daysAsked(text, last = 60) {
  const numbers = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 };
  const first = text.match(/\bfirst (?:(\d{1,2}|one|two|three|four|five|six|seven) )?days?\b/);
  if (first) {
    const n = numbers[first[1]] || Number(first[1]) || 1;
    return Array.from({ length: Math.min(n, last) }, (_, i) => i + 1);
  }
  const range = text.match(/\bdays? (\d{1,2})\s*(?:-|to|until|through)\s*(?:day )?(\d{1,2})\b/);
  if (range && Number(range[1]) < Number(range[2])) return Array.from({ length: Number(range[2]) - Number(range[1]) + 1 }, (_, i) => Number(range[1]) + i);
  const single = [...text.matchAll(/\bday (\d{1,2})\b/g)].map((m) => Number(m[1]));
  if (single.length) return [...new Set(single)];
  return /\blast (?:\w+ )?days?\b/.test(text) ? [] : null;
}

/**
 * question  as typed
 * history   ordinary chat turns, oldest first (messages may carry meta.clarify)
 * Returns { question, text, topic, places, days, compare, clarify }.
 *   text      spelling corrected, for searching
 *   clarify   { topic, question, options } when we have to ask which trek
 */
export async function understand({ question, history = [], page, trekSlug, places, byMeaning = topicByMeaning } = {}) {
  const all = places || (await getPlaces());
  let asked = question;
  let text = correctSpelling(question, all);
  let found = matchPlaces(text, all);

  // The reply to "Which trek?": put it together with the question it answers.
  const pending = history[history.length - 1]?.meta?.clarify;
  if (pending && found.places.length && text.split(' ').length <= 8) {
    asked = `${pending.question} (${found.places.map((p) => p.title).join(' or ')})`;
    text = `${correctSpelling(pending.question, all)} ${text}`;
    found = matchPlaces(text, all);
  }

  const isContact = CONTACT_INTENT.test(text);
  let topic = isContact ? null : TOPICS.find((t) => t.words.test(text)) || null;
  if (!topic && !isContact) {
    topic = await byMeaning(text, all).catch((err) => {
      console.warn('[chatbot] topic check skipped:', err.message);
      return null;
    });
  }

  const compare = found.places.length > 1 && !found.ambiguous && COMPARE.test(text);
  const general = GENERAL.test(text);
  let chosen = found.places;
  if (!chosen.length && !isContact) {
    const pageSlug = trekSlug || (['trek', 'tour'].includes(page?.kind) ? page.slug : null);
    const onPage = all.find((p) => p.slug === pageSlug);
    if (onPage && !(general && !THIS_TRIP.test(text))) chosen = [onPage];
    // Without a page to go by, "how long is it?" is about the trek they mentioned last.
    if (!chosen.length && topic && !general) {
      for (const m of [...history].reverse().filter((h) => h.role === 'user')) {
        const earlier = matchPlaces(correctSpelling(m.content, all), all);
        if (earlier.places.length) {
          chosen = earlier.ambiguous ? [] : earlier.places.slice(0, 2);
          break;
        }
      }
    }
  }

  let clarify = null;
  const wantsPlace = topic && (topic.needsPlace || (topic.ask && THIS_TRIP.test(text)));
  if (wantsPlace && ((!chosen.length && !general) || (found.ambiguous && !compare))) {
    const inRegion = page?.kind === 'region' ? all.filter((p) => p.kind === 'trek' && p.region === page.slug) : [];
    const from = found.ambiguous ? found.places : inRegion.length ? inRegion : all.filter((p) => p.kind === 'trek');
    const options = [...from].sort((a, b) => (topic.id === 'itinerary' ? b.days - a.days : 0)).slice(0, 6).map((p) => p.title);
    if (options.length > 1) clarify = { topic: topic.id, question: asked, options };
    else if (options.length === 1) chosen = from.slice(0, 1);
  }

  return {
    question: asked,
    text,
    topic: topic?.id || null,
    places: found.ambiguous && clarify ? [] : chosen.slice(0, 3),
    days: topic?.id === 'itinerary' ? daysAsked(text) : null,
    compare,
    isContact,
    clarify,
  };
}

export function clarifyAnswer({ topic, options }) {
  return `Which ${options.every((o) => /tour|safari|highlights/i.test(o)) ? 'tour' : 'trek'} do you mean? Choose one below, or type its name, and I'll give you ${topicById(topic)?.ask || 'the details'}.`;
}
