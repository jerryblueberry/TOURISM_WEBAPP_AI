import { getChatModel } from '../chatbot/llm.js';

/**
 * Admin content translation (EN -> FR, extensible).
 *
 * Uses the same Groq + LangChain model wrapper as the chatbot (`invokeWithFallback`: retry on
 * rate limit, fall back to the secondary model). Callers send an arbitrary JSON shape
 * (`{ "content.overview": "...", "borders": ["India"], "visaTypes": [{type:"Tourist"}] }`);
 * we flatten it to a list of strings, translate those in small batches, and rebuild the exact same
 * shape. The model therefore never sees (and can never break) keys or structure.
 */

export const LANGUAGE_NAMES = {
  en: 'English',
  fr: 'French',
  de: 'German',
  es: 'Spanish',
  ne: 'Nepali',
  zh: 'Simplified Chinese',
};

/** Max characters / segments sent to the model in one request. */
export const BATCH_LIMITS = { chars: 3000, segments: 30 };

/** Give up on the remaining batches after this long so the HTTP request always returns. */
export const REQUEST_BUDGET_MS = 100_000;
const MAX_ATTEMPTS = 4;
const MAX_WAIT_MS = 15_000;

const GLOSSARY = {
  fr: [
    ['Kathmandu', 'Katmandou'],
    ['Nepal', 'Népal'],
    ['Bhutan', 'Bhoutan'],
    ['Himalaya(s)', 'Himalaya'],
    ['trek / trekking', 'trek / randonnée en montagne'],
    ['teahouse', 'maison de thé (lodge)'],
    ['Sherpa', 'Sherpa'],
    ['permit', 'permis'],
    ['monsoon', 'mousson'],
    ['rhododendron', 'rhododendron'],
    ['base camp', 'camp de base'],
  ],
};

/** Strings that must be copied verbatim (URLs, emails, numbers, symbols, codes). */
export function isTranslatable(text) {
  if (typeof text !== 'string') return false;
  const t = text.trim();
  if (!t) return false;
  if (/^(https?:\/\/|www\.)\S+$/i.test(t)) return false;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return false;
  // Needs at least two letters (any script) to be worth translating.
  const letters = t.match(/\p{L}/gu);
  if (!letters || letters.length < 2) return false;
  // Pure number / currency / unit-like tokens: "8849", "$50", "+977"
  if (/^[\d\s.,:+\-–/$€£₨%()]+$/.test(t)) return false;
  return true;
}

/**
 * Flatten every string leaf of `items` into segments and remember how to put it back.
 * Returns { segments: [{ id, text, path }], skeleton }
 */
export function flatten(items) {
  const segments = [];
  const visit = (value, path) => {
    if (typeof value === 'string') {
      const id = segments.length;
      segments.push({ id, text: value, path, translatable: isTranslatable(value) });
      return { __seg: id };
    }
    if (Array.isArray(value)) return value.map((v, i) => visit(v, [...path, i]));
    if (value && typeof value === 'object') {
      const out = {};
      for (const [k, v] of Object.entries(value)) out[k] = visit(v, [...path, k]);
      return out;
    }
    return value; // numbers, booleans, null pass through
  };
  const skeleton = {};
  for (const [key, value] of Object.entries(items || {})) skeleton[key] = visit(value, [key]);
  return { segments, skeleton };
}

/** Rebuild the original shape, substituting translated text by segment id. */
export function rebuild(skeleton, textById) {
  const walk = (node) => {
    if (node && typeof node === 'object' && !Array.isArray(node) && '__seg' in node && Object.keys(node).length === 1) {
      return textById.get(node.__seg) ?? '';
    }
    if (Array.isArray(node)) return node.map(walk);
    if (node && typeof node === 'object') {
      const out = {};
      for (const [k, v] of Object.entries(node)) out[k] = walk(v);
      return out;
    }
    return node;
  };
  return walk(skeleton);
}

/** Split segments into batches bounded by characters and count. */
export function chunkSegments(segments, limits = BATCH_LIMITS) {
  const batches = [];
  let current = [];
  let chars = 0;
  for (const seg of segments) {
    const len = seg.text.length;
    if (current.length && (chars + len > limits.chars || current.length >= limits.segments)) {
      batches.push(current);
      current = [];
      chars = 0;
    }
    current.push(seg);
    chars += len;
  }
  if (current.length) batches.push(current);
  return batches;
}

/** Tolerant JSON extraction: strips code fences / leading prose. */
export function parseModelJson(raw) {
  const text = Array.isArray(raw)
    ? raw.map((p) => (typeof p === 'string' ? p : p?.text || '')).join('')
    : String(raw ?? '');
  const cleaned = text.replace(/```(?:json)?/gi, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('Model did not return JSON');
  return JSON.parse(cleaned.slice(start, end + 1));
}

export function buildMessages({ source, target, batch, context }) {
  const from = LANGUAGE_NAMES[source] || source;
  const to = LANGUAGE_NAMES[target] || target;
  const glossary = (GLOSSARY[target] || []).map(([a, b]) => `- ${a} => ${b}`).join('\n');
  const system = [
    `You are a professional travel-content translator for a Himalayan trekking and tourism company (Yatra Himalaya).`,
    `Translate from ${from} to ${to}. Write natural, polished ${to} suitable for a tourism website: warm, clear, accurate. Do not summarise, add, or omit information.`,
    `Rules:`,
    `- Return ONLY valid JSON: {"translations":[{"id":<number>,"text":"<translation>"}]} with exactly one entry per input id.`,
    `- Keep numbers, units, currency amounts, dates, URLs, emails, phone numbers, emoji and HTML/markdown formatting unchanged.`,
    `- Keep brand names and proper names of people/organisations unchanged. Use the standard ${to} form for well-known places.`,
    `- Short fragments (a single word or label) must stay short; do not turn them into sentences.`,
    `- Copy the capitalization style of each source text: if it starts with a capital letter (names, labels, month and season names, list items) the translation must start with a capital letter too. Translate every word, including words inside parentheses.`,
    glossary ? `Glossary (use these forms):\n${glossary}` : '',
    context ? `Context: ${context}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  const user = JSON.stringify({ items: batch.map((s) => ({ id: s.id, text: s.text })) });
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Groq says "Please try again in 2.6325s" / "in 340ms". Returns milliseconds or null. */
export function parseRetryAfter(message) {
  const m = /try again in\s+([\d.]+)\s*(ms|s)\b/i.exec(String(message || ''));
  if (!m) return null;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) return null;
  return Math.ceil(m[2].toLowerCase() === 'ms' ? n : n * 1000);
}

export function isRateLimit(err) {
  const status = err?.status || err?.response?.status;
  return status === 429 || /rate_limit|tokens per minute|rate limit/i.test(String(err?.message || ''));
}

/**
 * One model call with rate-limit handling tailored to translation:
 *  - waits exactly as long as Groq asks (plus a small margin) instead of a blind 8s,
 *  - up to MAX_ATTEMPTS tries, switching to the fallback model after the first limit,
 *  - low reasoning effort, so the hidden "thinking" tokens don't eat the per-minute budget.
 */
export async function invokeTranslationModel(messages, { deadline = Infinity, wait = sleep } = {}) {
  let lastError;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const model = getChatModel({ temperature: 0.1, fallback: attempt >= 2, reasoningEffort: 'low' });
    try {
      const res = await model.invoke(messages);
      return res?.content;
    } catch (err) {
      lastError = err;
      if (!isRateLimit(err)) {
        const status = err?.status || err?.response?.status;
        if (status >= 500 && attempt < MAX_ATTEMPTS - 1) {
          await wait(1000 * (attempt + 1));
          continue;
        }
        throw err;
      }
      const delay = Math.min(MAX_WAIT_MS, (parseRetryAfter(err.message) ?? 4000 * (attempt + 1)) + 500);
      if (Date.now() + delay > deadline) break;
      console.warn(`[translate] rate limited, retrying in ${delay}ms (attempt ${attempt + 1}/${MAX_ATTEMPTS})`);
      await wait(delay);
    }
  }
  if (lastError && isRateLimit(lastError)) lastError.rateLimited = true;
  throw lastError;
}

/** Translate one batch; returns Map<id, text>. Throws on unparseable output. */
export async function translateBatch(batch, { source, target, context, invoke = invokeTranslationModel }) {
  const raw = await invoke(buildMessages({ source, target, batch, context }));
  const parsed = parseModelJson(raw);
  const list = Array.isArray(parsed?.translations) ? parsed.translations : [];
  const out = new Map();
  for (const entry of list) {
    if (entry && Number.isInteger(entry.id) && typeof entry.text === 'string') {
      out.set(entry.id, entry.text.trim());
    }
  }
  return out;
}

/**
 * Translate a JSON-shaped payload.
 * @returns {{ translations: object, stats: { translated: number, kept: number, failed: string[] } }}
 */
export async function translateItems(items, { source = 'en', target = 'fr', context, invoke, budgetMs = REQUEST_BUDGET_MS } = {}) {
  const deadline = Date.now() + budgetMs;
  const call = invoke || ((messages) => invokeTranslationModel(messages, { deadline }));
  const { segments, skeleton } = flatten(items);
  const toTranslate = segments.filter((s) => s.translatable);
  const textById = new Map(segments.map((s) => [s.id, s.text])); // default = keep original
  const failedIds = new Set();

  const batches = chunkSegments(toTranslate);
  for (const batch of batches) {
    if (Date.now() > deadline) {
      // Out of time: report these as failed so the admin can simply run it again.
      batch.forEach((s) => failedIds.add(s.id));
      continue;
    }
    let result;
    try {
      result = await translateBatch(batch, { source, target, context, invoke: call });
    } catch (err) {
      // Rate limits are already retried inside the invoke; only retry malformed output here.
      if (err?.rateLimited) {
        console.warn('[translate] batch failed (rate limited):', String(err.message).slice(0, 160));
        batch.forEach((s) => failedIds.add(s.id));
        continue;
      }
      try {
        result = await translateBatch(batch, { source, target, context, invoke: call });
      } catch (err2) {
        console.warn('[translate] batch failed:', err2.message);
        batch.forEach((s) => failedIds.add(s.id));
        continue;
      }
    }
    for (const seg of batch) {
      const text = result.get(seg.id);
      if (text) textById.set(seg.id, text);
      else failedIds.add(seg.id);
    }
  }

  // Segments the model failed on are blanked (so the UI leaves them empty rather than copying English).
  for (const id of failedIds) textById.set(id, '');

  const failedKeys = new Set(segments.filter((s) => failedIds.has(s.id)).map((s) => String(s.path[0])));
  return {
    translations: rebuild(skeleton, textById),
    stats: {
      translated: toTranslate.length - failedIds.size,
      kept: segments.length - toTranslate.length,
      failed: [...failedKeys],
    },
  };
}
