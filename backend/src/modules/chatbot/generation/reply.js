import { z } from 'zod';

/**
 * Turns the model's raw output into what a traveller may see. The internal fields (which notes were used,
 * confidence, follow-ups) are read here and never stay in the visible text, whatever shape the model replies in.
 */

const replySchema = z.object({
  answer: z.string().min(1),
  usedSources: z.array(z.coerce.number()).catch([]),
  status: z.enum(['answered', 'not_covered', 'unrelated']).catch('answered'),
  confidence: z.enum(['high', 'medium', 'low']).catch('medium'),
  suggestedFollowUps: z.array(z.string()).catch([]),
});

/** gpt-oss models can be held to an exact JSON shape; other models are asked for JSON. */
export function replyFormat(model) {
  if (!/gpt-oss/i.test(String(model || ''))) return { type: 'json_object' };
  return {
    type: 'json_schema',
    json_schema: {
      name: 'travel_reply',
      strict: true,
      schema: {
        type: 'object',
        properties: {
          answer: { type: 'string' },
          usedSources: { type: 'array', items: { type: 'integer' } },
          status: { type: 'string', enum: ['answered', 'not_covered', 'unrelated'] },
          confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
          suggestedFollowUps: { type: 'array', items: { type: 'string' } },
        },
        required: ['answer', 'usedSources', 'status', 'confidence', 'suggestedFollowUps'],
        additionalProperties: false,
      },
    },
  };
}

const LABEL_START = String.raw`^[\s>*#-]*["'\x60]?`;
const LABEL_END = String.raw`["'\x60]?\**\s*:\**`;
const INTERNAL_LINE = new RegExp(
  `${LABEL_START}(?:used[ _]?sources${LABEL_END}|suggested[ _-]?follow[ _-]?ups${LABEL_END}|confidence${LABEL_END}\\s*\\**["']?(?:high|medium|low)\\b)`,
  'i'
);
const NOT_PROVIDED = /[:(]\s*\**\s*\(?(?:not (?:provided|available|listed|specified)|n\/a|unknown)\)?\.?\**\s*$/i;
const CONTACT_LABEL = /\b(phone|e-?mail|whats ?app|address|office|hours|website)\b/i;

/** Remove anything internal, and contact lines that only say a detail is missing. */
export function cleanReplyText(text) {
  const lines = String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/^\s*```(?:json|markdown)?\s*/i, '')
    .replace(/\s*```\s*$/, '')
    .replace(/^\s*\**"?answer"?\**\s*:\**\s*/i, '')
    .split('\n');
  const internalAt = lines.findIndex((l) => INTERNAL_LINE.test(l));
  return (internalAt === -1 ? lines : lines.slice(0, internalAt))
    .filter((l) => !(CONTACT_LABEL.test(l) && NOT_PROVIDED.test(l)) && !/contact details not provided/i.test(l))
    .join('\n')
    .replace(/[\u00a0\u202f]/g, ' ') // models like non-breaking spaces and hyphens; plain ones are easier to check
    .replace(/[\u2010\u2011]/g, '-')
    .replace(/【[^】]*】/g, '') // citation marks some models add
    .replace(/[ \t]*[[(](?:id\s*=\s*)?ck_[a-z0-9]+(?:\s*,\s*(?:id\s*=\s*)?ck_[a-z0-9]+)*[\])]/gi, '')
    .replace(/\bck_[a-z0-9]{6,}\b/gi, '')
    .replace(/[ \t]*(?:\[\d{1,2}\])+(?!\()/g, '')
    .replace(/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/gm, '')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** The answer inside JSON that was cut off or is slightly broken. */
function answerFromBrokenJson(raw) {
  const m = raw.match(/"answer"\s*:\s*"((?:[^"\\]|\\.)*)/);
  if (!m) return null;
  try {
    return JSON.parse(`"${m[1].replace(/\\$/, '').replace(/\n/g, '\\n')}"`);
  } catch {
    return null;
  }
}

/** Always returns a clean { answer, usedSources, status, confidence, suggestedFollowUps }. usedSources is null when unknown. */
export function parseReply(raw) {
  const text = String(raw || '').trim();
  const json = text.match(/\{[\s\S]*\}/);
  if (json) {
    try {
      const reply = replySchema.parse(JSON.parse(json[0]));
      return { ...reply, answer: cleanReplyText(reply.answer) };
    } catch {
      /* fall through: treat it as text */
    }
  }
  const answer = /^(?:```(?:json)?\s*)?\{/.test(text) ? answerFromBrokenJson(text) : text;
  return { answer: cleanReplyText(answer), usedSources: null, status: 'answered', confidence: 'medium', suggestedFollowUps: [] };
}

/** Up to two pages worth opening for more detail, from the notes the answer really used. */
export function pagesFor(chunks, page) {
  const seen = new Set(page?.path ? [page.path] : []);
  const pages = [];
  for (const c of chunks) {
    const href = c.entityType === 'company' ? '/contact' : c.metadata?.href;
    if (!href || href === '/' || !/^(\/(?!\/)|https?:\/\/)/.test(href) || seen.has(href)) continue;
    seen.add(href);
    const title = c.entityType === 'company' ? 'Contact page' : c.entityType === 'custom' ? 'Read more' : c.entityType === 'gear' ? 'Rental gear' : c.title;
    pages.push({ title, href });
    if (pages.length === 2) break;
  }
  return pages;
}

/** Keep links to pages we know. A link the model made up becomes plain text; a bare known path gets a name. */
export function keepKnownLinks(text, pages) {
  const known = new Map([['/contact', 'contact page'], ['/resources/gear', 'gear rental page'], ...pages.map((p) => [p.href, p.title])]);
  return String(text || '')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (all, label, href) => (known.has(href) ? all : label))
    .replace(/(^|\s|(?<!\])\()(\*{0,2})(\/[a-z0-9][a-z0-9/-]*)\2(?=[\s).,;:!?]|$)/gim, (all, before, _b, path) =>
      known.has(path) ? `${before}[${known.get(path)}](${path})` : all
    );
}
