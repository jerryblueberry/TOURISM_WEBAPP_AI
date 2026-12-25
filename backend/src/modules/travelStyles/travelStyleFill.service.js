import { prisma } from '../../lib/prisma.js';
import { getChatModel } from '../chatbot/llm.js';
import { retrieve } from '../chatbot/retrieval/retriever.js';
import { parseFillJson } from '../treks/trekFill.service.js';
import { ChatbotError } from '../chatbot/errors.js';
import { STYLE_CATEGORIES, canonicalCategory } from './travelStyle.mapper.js';

/**
 * Draft one travel-style tab from the style name.
 * Nothing is saved. The admin reviews the fields and presses Create or Update.
 */

export const STYLE_FILL_TABS = ['basic', 'header', 'highlights', 'faqs', 'seo'];

const TAB_GUIDE = {
  basic:
    `category (${STYLE_CATEGORIES.join(', ')}), tagline, shortDescription (one or two sentences), longDescription (at least 80 words, different from shortDescription)`,
  header: 'heroTitle, heroSubtitle',
  highlights:
    'features (up to 8 short badges), whyChooseTitle, reasons (3 to 6 objects with title and description)',
  faqs: 'faqs: 4 to 6 objects with question and answer',
  seo: 'seoTitle (about 60 characters), seoDescription (about 155 characters), keywords',
};

const MIN_FIELDS = {
  basic: 3,
  header: 2,
  highlights: 2,
  faqs: 1,
  seo: 2,
};

const clip = (value, max) => String(value ?? '').trim().slice(0, max);

function strings(value, maxItems = 8, maxLen = 160) {
  const raw = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/\n|;/) : [];
  const list = [];
  for (const item of raw) {
    const text = String(item ?? '').trim();
    if (!text) continue;
    const parts = text.split(',').map((part) => part.trim()).filter(Boolean);
    const splitList = parts.length > 1 && !text.includes(':') && parts.every((part) => part.length <= 48);
    list.push(...(splitList ? parts : [text]));
  }
  const out = [];
  for (const item of list) {
    const text = clip(item, maxLen);
    if (text && !out.includes(text)) out.push(text);
    if (out.length >= maxItems) break;
  }
  return out;
}

function putText(fields, path, value, max) {
  const text = clip(value, max);
  if (text) fields[path] = text;
}

function putList(fields, path, value, maxItems = 8, maxLen = 160) {
  const list = strings(value, maxItems, maxLen);
  if (list.length) fields[path] = list;
}

function reasonRows(value) {
  const list = Array.isArray(value) ? value : [];
  const out = [];
  for (const row of list) {
    const title = clip(row?.title || row?.reason, 120);
    const description = clip(row?.description, 400);
    if (!title) continue;
    out.push({ title, description });
    if (out.length >= 12) break;
  }
  return out;
}

function faqRows(value) {
  const list = Array.isArray(value) ? value : [];
  const out = [];
  for (const row of list) {
    const question = clip(row?.question, 180);
    const answer = clip(row?.answer, 600);
    if (question && answer) out.push({ question, answer });
    if (out.length >= 8) break;
  }
  return out;
}

/** Keep only fields this tab owns, in the shape the travel style form stores. */
export function sanitizeStyleTab(tab, raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fields = {};

  if (tab === 'basic') {
    const category = canonicalCategory(src.category);
    if (category) fields.category = category;
    putText(fields, 'tagline', src.tagline, 200);
    putText(fields, 'description', src.shortDescription || src.description, 400);
    putText(fields, 'longDescription', src.longDescription || src.about, 4000);
  }

  if (tab === 'header') {
    putText(fields, 'hero.title', src.heroTitle || src.title, 150);
    putText(fields, 'hero.subtitle', src.heroSubtitle || src.subtitle, 300);
  }

  if (tab === 'highlights') {
    putList(fields, 'features', src.features || src.highlights, 12, 80);
    putText(fields, 'whyChoose.title', src.whyChooseTitle || src.whyChoose?.title, 120);
    const reasons = reasonRows(src.reasons || src.whyChoose?.reasons);
    if (reasons.length) fields['whyChoose.reasons'] = reasons;
  }

  if (tab === 'faqs') {
    const faqs = faqRows(src.faqs);
    if (faqs.length) fields.faqs = faqs;
  }

  if (tab === 'seo') {
    putText(fields, 'seo.metaTitle', src.seoTitle || src.metaTitle, 120);
    putText(fields, 'seo.metaDescription', src.seoDescription || src.metaDescription, 320);
    putList(fields, 'seo.keywords', src.keywords, 12, 60);
  }

  return fields;
}

function messageText(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map((part) => (typeof part === 'string' ? part : part?.text || '')).join('');
  return String(content ?? '');
}

function tokenBudget(tab) {
  if (tab === 'highlights' || tab === 'faqs' || tab === 'basic') return 2800;
  return 2200;
}

async function invokeModel(messages, maxTokens, fallback = false) {
  const model = getChatModel({ temperature: 0.2, reasoningEffort: 'low', maxTokens, ...(fallback ? { fallback: true } : {}) });
  const res = await model.invoke(messages);
  return parseFillJson(messageText(res?.content));
}

async function askModel(messages, maxTokens) {
  try {
    return await invokeModel(messages, maxTokens);
  } catch (err) {
    const status = err?.status || err?.response?.status;
    if (status === 429 || /rate_limit/i.test(String(err?.message || ''))) return invokeModel(messages, maxTokens, true);
    if (err?.message === 'Model did not return JSON') return invokeModel(messages, maxTokens);
    throw err;
  }
}

function compactStyle(style) {
  const content = style.content && typeof style.content === 'object' ? style.content : {};
  const settings = style.settings && typeof style.settings === 'object' ? style.settings : {};
  return {
    name: style.name,
    category: settings.category || content.category,
    tagline: clip(content.tagline, 80) || undefined,
    description: clip(content.description || content.shortDescription, 180) || undefined,
  };
}

async function similarStyles(name, styleId) {
  const words = String(name || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 3 && !['style', 'tours', 'travel'].includes(word))
    .slice(0, 4);
  const rows = await prisma.travelStyle.findMany({
    where: {
      ...(styleId ? { id: { not: styleId } } : {}),
      OR: [{ name: { contains: name, mode: 'insensitive' } }, ...words.map((word) => ({ name: { contains: word, mode: 'insensitive' } }))],
    },
    take: 3,
    select: { name: true, content: true, settings: true },
  });
  return rows.map(compactStyle);
}

async function knowledgeFor(name, tab) {
  try {
    const found = await Promise.race([
      retrieve({ question: `${name} ${tab} Himalayan travel style`, k: 4 }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('retrieve timeout')), 8000)),
    ]);
    return (found.chunks || []).slice(0, 4).map((chunk) => ({
      title: clip(chunk.title, 80),
      text: clip(chunk.content, 500),
    }));
  } catch (err) {
    console.warn('[style-fill] knowledge lookup skipped:', String(err.message).slice(0, 120));
    return [];
  }
}

async function loadThisStyle(styleId) {
  if (!styleId) return null;
  const style = await prisma.travelStyle.findFirst({
    where: { id: styleId },
    select: { name: true, content: true, settings: true, hero: true },
  });
  if (!style) return null;
  const content = style.content && typeof style.content === 'object' ? style.content : {};
  const settings = style.settings && typeof style.settings === 'object' ? style.settings : {};
  const hero = style.hero && typeof style.hero === 'object' ? style.hero : {};
  return {
    name: style.name,
    category: settings.category || content.category,
    tagline: clip(content.tagline, 120) || undefined,
    description: clip(content.description || content.shortDescription, 220) || undefined,
    heroTitle: clip(hero.title, 120) || undefined,
  };
}

function mergeDraft(first, second) {
  const out = { ...(first || {}) };
  for (const [key, value] of Object.entries(second || {})) {
    const current = out[key];
    const missing = current === undefined || current === '' || (Array.isArray(current) && current.length === 0);
    if (missing) out[key] = value;
    else if ((key === 'faqs' || key === 'whyChoose.reasons') && Array.isArray(value) && value.length > current.length) out[key] = value;
  }
  return out;
}

function draftScore(tab, fields) {
  if (tab === 'faqs') return fields.faqs?.length || 0;
  if (tab === 'highlights') return (fields.features?.length || 0) + (fields['whyChoose.reasons']?.length || 0);
  return Object.keys(fields || {}).length;
}

/**
 * @returns {{ fields: object, sources: string[] }}
 */
export async function fillStyleTab({ name, tab, styleId, known = {} }) {
  const [similar, knowledge, thisStyle] = await Promise.all([
    similarStyles(name, styleId),
    knowledgeFor(name, tab),
    loadThisStyle(styleId),
  ]);

  const messages = [
    {
      role: 'system',
      content: [
        'You draft English fields for one tab of a travel-style page for Yatra Himalaya, a Himalayan trekking company.',
        'A travel style groups treks and tours, such as Peak Climbing or Cultural Tours.',
        'Use similar styles and notes when they match this style. Draft a practical value for every key on this tab.',
        'Stay with the style named by the editor. Do not describe a different style.',
        'Keywords and other list keys must be JSON arrays of short items.',
        'Do not invent photo links, file links, official website URLs, publish status, a menu icon, a different style name, or a URL slug.',
        'Return only one JSON object with every key listed for this tab. No markdown. Use null for a value you cannot fill. Never write N/A. Keep every string on one line.',
        `Keys for this tab: ${TAB_GUIDE[tab]}.`,
      ].join(' '),
    },
    {
      role: 'user',
      content: JSON.stringify({
        name: thisStyle?.name || name,
        tab,
        alreadyChosen: { ...known, ...(thisStyle || {}) },
        similarStyles: similar,
        notes: knowledge,
      }),
    },
  ];

  let raw;
  try {
    raw = await askModel(messages, tokenBudget(tab));
  } catch (err) {
    if (err instanceof ChatbotError) throw err;
    throw err;
  }

  let fields = sanitizeStyleTab(tab, raw);
  if (draftScore(tab, fields) < (MIN_FIELDS[tab] || 2)) {
    try {
      const again = await askModel(
        [
          ...messages,
          { role: 'assistant', content: JSON.stringify(raw) },
          { role: 'user', content: 'That draft left keys empty. Return the same JSON object again with a practical value for every key on this tab.' },
        ],
        tokenBudget(tab)
      );
      fields = mergeDraft(fields, sanitizeStyleTab(tab, again));
    } catch (err) {
      if (!draftScore(tab, fields)) throw err;
    }
  }

  return {
    fields,
    sources: [...similar.map((item) => item.name), ...knowledge.map((item) => item.title)].filter(Boolean).slice(0, 5),
  };
}
