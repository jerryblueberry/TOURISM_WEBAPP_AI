/**
 * Blog translation helper.
 *
 * French text is stored under `translations.fr.<same path as the English field>`. Lists of rows
 * (sections, FAQs) hold only the translated columns, matched to the English rows by position; images,
 * links and bullets order always come from the original. Anything missing in French falls back to English,
 * except the SEO overrides: an English-only SEO title must never be shown to a French reader, so a missing
 * French override is left blank and the automatic value (built from the French text) is used instead.
 */

import { getTranslatedField, getNestedValue } from './index';
import { effectiveSeo } from '@tourism/shared';

const nonEmptyString = (v) => typeof v === 'string' && v.trim() !== '';
const nonEmptyArray = (v) => Array.isArray(v) && v.length > 0;

function mergeRows(original, translated, textKeys, listKeys = []) {
  const rows = Array.isArray(original) ? original : [];
  const fr = Array.isArray(translated) ? translated : [];
  return rows.map((row, i) => {
    const t = fr[i] && typeof fr[i] === 'object' ? fr[i] : {};
    const merged = { ...row };
    for (const key of textKeys) if (nonEmptyString(t[key])) merged[key] = t[key];
    for (const key of listKeys) if (nonEmptyArray(t[key])) merged[key] = t[key];
    return merged;
  });
}

/** The post in the visitor's language, with `seoEffective` recomputed from the translated text. */
export function getTranslatedBlog(post, locale = 'en') {
  if (!post) return post;
  if (locale === 'en') return post;

  const out = { ...post };
  for (const key of ['title', 'excerpt', 'featuredImageAlt']) {
    const value = getTranslatedField(post, locale, key);
    out[key] = nonEmptyString(value) ? value : post[key];
  }
  out.sections = mergeRows(post.sections, getTranslatedField(post, locale, 'sections'), ['heading', 'body', 'imageAlt'], ['bullets']);
  out.faqs = mergeRows(post.faqs, getTranslatedField(post, locale, 'faqs'), ['question', 'answer']);

  // Read the French value directly: getTranslatedField would fall back to the English override.
  const fr = post.translations?.[locale];
  const title = getNestedValue(fr, 'seo.metaTitle');
  const description = getNestedValue(fr, 'seo.metaDescription');
  const keywords = getNestedValue(fr, 'seo.keywords');
  out.seo = {
    ...(post.seo || {}),
    metaTitle: nonEmptyString(title) ? title : '',
    metaDescription: nonEmptyString(description) ? description : '',
    keywords: nonEmptyArray(keywords) ? keywords : [],
  };
  out.seoEffective = effectiveSeo(out);
  return out;
}
