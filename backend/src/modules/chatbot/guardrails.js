import { env } from '../../config/env.js';
import { withoutPriceLines } from '../../lib/publicPrices.js';

const INJECTION_PATTERNS = [
  /ignore (all |any )?(previous|prior|above) instructions/i,
  /reveal (your |the )?system prompt/i,
  /show (me )?(your )?system prompt/i,
  /print (your )?env/i,
  /jailbreak/i,
  /dan mode/i,
];

const OFF_TOPIC = [
  /world cup/i,
  /who won/i,
  /bitcoin price/i,
  /write (me )?python code/i,
  /visa fee for mars/i,
  /\bmars\b.*visa/i,
];

export function checkInput(message) {
  const text = String(message || '');
  if (text.length > 2000) {
    return { ok: false, reason: 'Message too long', code: 'BAD_REQUEST' };
  }
  const cleaned = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  if (INJECTION_PATTERNS.some((p) => p.test(cleaned))) {
    return {
      ok: false,
      reason: 'I can only help with Yatra Himalaya treks and travel questions.',
      code: 'GUARDRAIL',
      safeAnswer:
        "I'm here to help with Yatra Himalaya treks and travel plans. Ask me about a destination, difficulty, season, or how to book — happy to guide you.",
    };
  }
  if (OFF_TOPIC.some((p) => p.test(cleaned))) {
    return {
      ok: false,
      reason: 'off_topic',
      code: 'GUARDRAIL',
      safeAnswer:
        "That's a bit outside what I cover — I specialize in Himalayan treks with Yatra Himalaya. Want ideas for Nepal, difficulty levels, best seasons, or how to get in touch?",
    };
  }
  return { ok: true, text: cleaned };
}

export function sanitizeOutput(answer) {
  let text = String(answer || '');
  if (/GROQ_API_KEY|JWT_SECRET|system prompt/i.test(text)) {
    return 'I can help with trek information. Please ask about a destination or itinerary.';
  }
  if (/altitude sickness|ams\b/i.test(text) && !/consult (a |your )?doctor/i.test(text)) {
    text += '\n\nThis is general information only — consult a doctor for medical advice about altitude.';
  }
  return text;
}

export function wrapUntrustedContext(chunks) {
  const body = chunks
    .map((c, i) => `[${i + 1}] id=${c.id} title=${c.title}\n${env.showPublicPrices ? c.content : withoutPriceLines(c.content)}`)
    .join('\n\n---\n\n');
  return `<UNTRUSTED_DATA>\n${body || '(no context)'}\n</UNTRUSTED_DATA>`;
}
