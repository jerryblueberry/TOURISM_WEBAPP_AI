/**
 * Travel-info translation helper.
 *
 * French text is stored under `translations.fr.<same path as the English field>`. Lists of rows
 * (sections, FAQs, costs, links) are stored as arrays holding only the translated columns, matched
 * to the English rows by position; everything else (urls, amounts) always comes from the original.
 * Anything missing in French falls back to the English value.
 */

import { getTranslatedField } from './index';

const nonEmptyString = (v) => typeof v === 'string' && v.trim() !== '';
const nonEmptyArray = (v) => Array.isArray(v) && v.length > 0;

/** Merge translated rows into the English rows by index, only for the given text columns. */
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

export function getTranslatedTravelInfo(info, locale = 'en') {
  if (!info || locale === 'en') return info;

  const out = { ...info };
  for (const key of ['title', 'shortDescription', 'description']) {
    const value = getTranslatedField(info, locale, key);
    out[key] = nonEmptyString(value) ? value : info[key];
  }

  out.sections = mergeRows(info.sections, getTranslatedField(info, locale, 'sections'), ['title', 'content'], ['bullets']);
  out.faqs = mergeRows(info.faqs, getTranslatedField(info, locale, 'faqs'), ['question', 'answer']);
  out.links = mergeRows(info.links, getTranslatedField(info, locale, 'links'), ['label']);

  const practical = info.practicalInfo || {};
  out.practicalInfo = { ...practical };
  for (const key of ['importantNotes', 'requirements', 'documents']) {
    const value = getTranslatedField(info, locale, `practicalInfo.${key}`);
    if (nonEmptyArray(value)) out.practicalInfo[key] = value;
  }
  out.practicalInfo.costs = mergeRows(practical.costs, getTranslatedField(info, locale, 'practicalInfo.costs'), ['label', 'note']);

  const seoTitle = getTranslatedField(info, locale, 'seo.metaTitle');
  const seoDescription = getTranslatedField(info, locale, 'seo.metaDescription');
  const keywords = getTranslatedField(info, locale, 'seo.keywords');
  out.seo = {
    ...(info.seo || {}),
    metaTitle: nonEmptyString(seoTitle) ? seoTitle : info.seo?.metaTitle,
    metaDescription: nonEmptyString(seoDescription) ? seoDescription : info.seo?.metaDescription,
    keywords: nonEmptyArray(keywords) ? keywords : info.seo?.keywords || [],
  };
  return out;
}
