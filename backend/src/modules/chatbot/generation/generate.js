import { z } from 'zod';
import { ChatPromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { RunnableSequence } from '@langchain/core/runnables';
import { invokeWithFallback } from '../llm.js';
import { wrapUntrustedContext, sanitizeOutput } from '../guardrails.js';
import { contactContext, enforceKnownContacts } from './contact.js';
import { ASSISTANT_VOICE, STRUCTURED_REPLY_HINT, EMPTY_ANSWER } from './voice.js';
import { travelerFollowUps } from './followUps.js';
import { pageFollowUps, pageHint } from './pageContext.js';

const structuredSchema = z.object({
  answer: z.string(),
  usedSources: z.array(z.string()).default([]),
  confidence: z.enum(['high', 'medium', 'low']).default('medium'),
  suggestedFollowUps: z.array(z.string()).default([]),
});

const SYSTEM = `${ASSISTANT_VOICE}

${STRUCTURED_REPLY_HINT}`;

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

function parseStructured(raw) {
  try {
    const jsonMatch = String(raw).match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    return structuredSchema.parse(JSON.parse(jsonMatch[0]));
  } catch {
    return null;
  }
}

function polishPlainText(text) {
  return String(text || '')
    .replace(/^```json\s*/i, '')
    .replace(/```$/i, '')
    .split('\n')
    .filter((line) => !/contact details not provided/i.test(line))
    .join('\n')
    .trim();
}

const DEFAULT_FOLLOW_UPS = [
  'Where is your Kathmandu office?',
  'Which trek is best for beginners?',
  'How do I book with you?',
];

export async function generateAnswer({ question, chunks, empty, page }) {
  if (empty || !chunks?.length) {
    return {
      answer: EMPTY_ANSWER,
      sources: [],
      confidence: 'low',
      suggestedFollowUps: travelerFollowUps(pageFollowUps(page), DEFAULT_FOLLOW_UPS),
      usedSources: [],
    };
  }

  const prompt = ChatPromptTemplate.fromMessages([
    ['system', SYSTEM + '\n\nCONTEXT:\n{context}'],
    ['human', '{question}'],
  ]);

  const contact = await contactContext();
  const hint = pageHint(page);
  const answer = await invokeWithFallback(async (llm) => {
    const chain = RunnableSequence.from([prompt, llm, new StringOutputParser()]);
    return chain.invoke({
      context: wrapUntrustedContext(chunks) + contact + (hint ? `\n\n${hint}` : ''),
      question,
    });
  });

  const parsed = parseStructured(answer);
  if (parsed) {
    return {
      answer: await enforceKnownContacts(sanitizeOutput(polishPlainText(parsed.answer))),
      sources: mapSources(
        (() => {
          if (!parsed.usedSources?.length) return chunks;
          const picked = chunks.filter((c) => parsed.usedSources.includes(c.id));
          return picked.length ? picked : chunks;
        })()
      ).slice(0, 6),
      confidence: parsed.confidence,
      suggestedFollowUps: travelerFollowUps(parsed.suggestedFollowUps, pageFollowUps(page)),
      usedSources: parsed.usedSources,
    };
  }

  return {
    answer: await enforceKnownContacts(sanitizeOutput(polishPlainText(answer))),
    sources: mapSources(chunks).slice(0, 6),
    confidence: 'medium',
    suggestedFollowUps: travelerFollowUps(pageFollowUps(page)),
    usedSources: chunks.map((c) => c.id),
  };
}
