/** Small helpers shared by the public blog pages. */

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.yatrahimalaya.com').replace(/\/$/, '');

export const blogPath = (slug) => `/blog/${slug}`;

/** Absolute URL for an image path or link (needed by Open Graph, JSON-LD and RSS). */
export function absoluteUrl(src) {
  if (!src) return undefined;
  if (/^https?:\/\//i.test(src)) return src;
  return `${SITE_URL}${src.startsWith('/') ? '' : '/'}${src}`;
}

export function formatDate(iso, language = 'en') {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Anchor id for the table of contents. Stable for the same heading, unique within a post. */
export function sectionAnchor(heading, index) {
  const base = String(heading || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
  return `${base || 'section'}-${index + 1}`;
}

/** Split text into paragraphs on blank lines (plain text only: nothing is ever injected as HTML). */
export const paragraphs = (text) =>
  String(text || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
