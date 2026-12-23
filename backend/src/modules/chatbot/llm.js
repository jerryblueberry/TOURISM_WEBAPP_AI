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
  return new ChatGroq({
    apiKey: cfg.groqApiKey,
    model: fallback ? cfg.groqFallbackModel : cfg.groqModel,
    temperature,
    maxRetries: 0,
    // gpt-oss models spend hidden "reasoning" tokens; callers doing simple work can turn that down.
    ...(reasoningEffort ? { reasoningEffort } : {}),
    ...(maxTokens ? { maxTokens } : {}),
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function invokeWithFallback(run, { temperature = 0.2 } = {}) {
  try {
    return await run(getChatModel({ temperature, fallback: false }));
  } catch (err) {
    const status = err?.status || err?.response?.status;
    const msg = String(err?.message || '');
    if (status === 429 || /rate_limit|tokens per minute/i.test(msg)) {
      console.warn('[llm] rate limited — backing off 8s then retry');
      await sleep(8000);
      try {
        return await run(getChatModel({ temperature, fallback: false }));
      } catch (err2) {
        console.warn('[llm] retry failed, trying fallback model');
        return run(getChatModel({ temperature, fallback: true }));
      }
    }
    if (status >= 500 || /timeout|503/i.test(msg)) {
      console.warn('[llm] primary failed, trying fallback model');
      return run(getChatModel({ temperature, fallback: true }));
    }
    throw err;
  }
}
