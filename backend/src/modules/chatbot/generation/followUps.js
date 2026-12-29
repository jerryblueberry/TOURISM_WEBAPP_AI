/**
 * Suggestion chips are questions the traveler would type, not instructions to the assistant.
 */
const REWRITES = [
  [/^tell me the /i, 'What is the '],
  [/^tell me about /i, 'What can you tell me about '],
  [/^tell me /i, 'What is '],
  [/^help me book\b/i, 'How can I book'],
  [/^book an office visit\b/i, 'Can I book an office visit'],
  [/^book an office appointment\b/i, 'Can I book an office appointment'],
];

export function asTravelerQuestion(text) {
  let value = String(text || '').replace(/\s+/g, ' ').trim();
  if (!value) return '';
  for (const [pattern, replacement] of REWRITES) {
    if (pattern.test(value)) {
      value = value.replace(pattern, replacement).trim();
      break;
    }
  }
  if (!/[?？]$/.test(value) && !/^(\d|(yes|no|cancel|reschedule|continue|rent|i need|change|show)\b)/i.test(value)) {
    value = `${value.replace(/[.!]+$/, '')}?`;
  }
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function travelerFollowUps(list, fallback = []) {
  const source = Array.isArray(list) && list.length ? list : fallback;
  const seen = new Set();
  const out = [];
  for (const item of source) {
    const question = asTravelerQuestion(item);
    const key = question.toLowerCase();
    if (!question || seen.has(key)) continue;
    seen.add(key);
    out.push(question);
    if (out.length === 3) break;
  }
  return out;
}
