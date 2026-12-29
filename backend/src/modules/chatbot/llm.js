import { ChatGroq } from '@langchain/groq';
import { getChatbotConfig } from './config.js';
import { ChatbotError, ChatbotErrorCode } from './errors.js';

/**
 * Groq chat model with optional fallback model on 429/5xx.
 */
export function getChatModel({ temperature = 0.2, fallback = false, reasoningEffort, maxTokens } = {}) {
  const cfg = getChatbotConfig();
  if (!cfg.groqApiKey) {
    throw new ChatbotError(ChatbotErrorCode.LLM_UNAVAILABLE, 'GROQ_API_KEY is not configured', 503);
  }
  const model = fallback ? cfg.groqFallbackModel : cfg.groqModel;
  return new ChatGroq({
    apiKey: cfg.groqApiKey,
    model,
    temperature,
    maxRetries: 0,
    // gpt-oss models spend hidden "reasoning" tokens; callers doing simple work can turn that down.
    ...(reasoningEffort && /gpt-oss/i.test(model) ? { reasoningEffort } : {}),
    ...(maxTokens ? { maxTokens } : {}),
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

const isRateLimit = (err) => (err?.status || err?.response?.status) === 429 || /rate_limit|tokens per minute/i.test(String(err?.message || ''));
const isOutage = (err) => (err?.status || err?.response?.status) >= 500 || /timeout|503/i.test(String(err?.message || ''));

/** How long Groq asks us to wait ("Please try again in 1.5s"), or null when it does not say. */
export function waitFromError(err) {
  const m = String(err?.message || '').match(/try again in (?:(\d+)m)?\s*([\d.]+)(ms|s)/i);
  if (!m) return null;
  return Math.ceil(Number(m[1] || 0) * 60_000 + Number(m[2]) * (m[3].toLowerCase() === 'ms' ? 1 : 1000));
}

const MAX_WAIT_MS = 6000;

/**
 * Run a request on the main model. When it is busy or down, use the backup model straight away: each model has
 * its own allowance. If both are busy, wait once if Groq says it will be short; a traveller is watching.
 */
export async function invokeWithFallback(run, { temperature = 0.2, reasoningEffort, getModel = getChatModel, wait = sleep } = {}) {
  const attempt = (fallback) => run(getModel({ temperature, reasoningEffort, fallback }));
  try {
    return await attempt(false);
  } catch (err) {
    if (!isRateLimit(err) && !isOutage(err)) throw err;
    console.warn('[llm] main model unavailable, trying the backup model');
    try {
      return await attempt(true);
    } catch (err2) {
      if (!isRateLimit(err2)) throw err2;
      const delay = Math.min(waitFromError(err) ?? Infinity, waitFromError(err2) ?? Infinity);
      if (delay > MAX_WAIT_MS) throw err2;
      await wait(delay + 250);
      return attempt((waitFromError(err2) ?? Infinity) < (waitFromError(err) ?? Infinity));
    }
  }
}
