import { autoSeo, articleText, clip, plainText, SEO_LIMITS, blogCategoryLabel } from '@tourism/shared';
import { invokeTranslationModel, parseModelJson } from '../translate/translate.service.js';

/**
 * AI-assisted search metadata for a post. The model only drafts the text; everything it returns is
 * length-limited and cleaned here, and the deterministic `autoSeo` result is used whenever the model is
 * unavailable or answers badly, so the editor always gets usable suggestions.
 */

const MAX_ARTICLE_CHARS = 6000;

export function buildSeoMessages(post, language = 'en') {
  const lang = language === 'fr' ? 'French' : 'English';
  const article = clip(articleText(post), MAX_ARTICLE_CHARS);
  const system = [
    'You are an SEO editor for Yatra Himalaya, a trekking and travel agency in Kathmandu, Nepal.',
    `Write search metadata in ${lang} for the blog post the user sends.`,
    'Return ONLY valid JSON: {"metaTitle": string, "metaDescription": string, "excerpt": string, "keywords": string[], "tags": string[]}.',
    `- metaTitle: at most ${SEO_LIMITS.title} characters, natural, includes the main topic, no brand name, no quotes, no clickbait.`,
    `- metaDescription: ${SEO_LIMITS.descriptionMin} to ${SEO_LIMITS.description - 5} characters, one or two plain sentences that say what the reader will learn. No emojis.`,
    '- excerpt: one or two sentences (at most 280 characters) that work as the card summary.',
    '- keywords: 5 to 8 search phrases people would type (lowercase, 1 to 4 words each), most important first.',
    '- tags: 3 to 6 short lowercase topic tags.',
    'Use only facts present in the post. Do not invent numbers, prices or claims.',
  ].join('\n');
  const user = JSON.stringify({
    title: plainText(post.title),
    category: post.category ? blogCategoryLabel(post.category) : '',
    summary: plainText(post.excerpt),
    article,
  });
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}

const list = (v, max, limit) =>
  [...new Set((Array.isArray(v) ? v : []).map((x) => plainText(x).toLowerCase()).filter((x) => x && x.length <= max))].slice(0, limit);

/** Clamp whatever the model sent to the field limits. */
export function cleanSeoSuggestion(raw) {
  const o = raw && typeof raw === 'object' ? raw : {};
  return {
    metaTitle: clip(o.metaTitle, SEO_LIMITS.title),
    metaDescription: clip(o.metaDescription, SEO_LIMITS.description),
    excerpt: clip(o.excerpt, 300),
    keywords: list(o.keywords, 60, 8),
    tags: list(o.tags, 40, 6),
  };
}

export async function suggestSeo(post, { language = 'en', invoke = invokeTranslationModel } = {}) {
  const fallback = autoSeo(post);
  const auto = { metaTitle: fallback.metaTitle, metaDescription: fallback.metaDescription, excerpt: clip(post.excerpt || fallback.metaDescription, 300), keywords: fallback.keywords, tags: [] };
  try {
    const raw = await invoke(buildSeoMessages(post, language));
    const s = cleanSeoSuggestion(parseModelJson(raw));
    return {
      source: 'ai',
      suggestion: {
        metaTitle: s.metaTitle || auto.metaTitle,
        metaDescription: s.metaDescription || auto.metaDescription,
        excerpt: s.excerpt || auto.excerpt,
        keywords: s.keywords.length ? s.keywords : auto.keywords,
        tags: s.tags,
      },
    };
  } catch (err) {
    console.warn('[blog] AI SEO suggestion failed, using automatic values:', String(err?.message || err).slice(0, 160));
    return { source: 'auto', suggestion: auto };
  }
}
