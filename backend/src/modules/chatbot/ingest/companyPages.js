/**
 * The About pages (team, safety, terms, legal) are written in the website's code rather than the database,
 * so the assistant reads them from the site itself.
 */
export const COMPANY_PAGES = [
  { path: '/about/team', title: 'Our team' },
  { path: '/about/safety', title: 'Altitude and safety' },
  { path: '/about/terms', title: 'Booking terms, payment and cancellation' },
  { path: '/about/legal', title: 'Licences and legal documents' },
];

const siteUrl = () => (process.env.FRONTEND_INTERNAL_URL || 'http://localhost:3000').replace(/\/$/, '');

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', hellip: '…' };
const decode = (text) =>
  text
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&([a-z]+);/gi, (all, name) => ENTITIES[name.toLowerCase()] ?? all);

const toText = (html) =>
  decode(
    html
      .replace(/<li\b[^>]*>/gi, '\n- ')
      .replace(/<br\s*\/?>|<\/(p|div|li|ul|ol|section|article|h[1-6])>/gi, '\n')
      .replace(/<[^>]+>/g, '')
  )
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line && line !== '-')
    .join('\n');

/** The readable part of a page, from its main heading to the footer: [{ heading, text }]. */
export function pageSections(html) {
  const start = html.search(/<h1\b/i);
  if (start === -1) return [];
  const end = html.indexOf('<footer', start);
  const body = html
    .slice(start, end === -1 ? undefined : end)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|svg|nav|button|template|noscript)\b[\s\S]*?<\/\1>/gi, ' ');
  return body
    .split(/(?=<h[1-3]\b)/i)
    .map((part) => {
      const m = part.match(/^<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/i);
      return m ? { heading: toText(m[1]).replace(/\n/g, ' '), text: toText(part.slice(m[0].length)) } : null;
    })
    .filter((s) => s?.heading && s.text);
}

/** Throws when a page cannot be read, so what was learned from it before is kept. */
export async function loadPageDocs({ fetchPage = fetch, pages = COMPANY_PAGES } = {}) {
  const docs = [];
  for (const page of pages) {
    const res = await fetchPage(`${siteUrl()}${page.path}`, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`${page.path} returned ${res.status}`);
    const sections = pageSections(await res.text());
    if (!sections.length) throw new Error(`${page.path} has no readable text`);
    for (const s of sections) {
      docs.push({ entityType: 'page', entityId: page.path, slug: page.path.split('/').pop(), title: page.title, href: page.path, section: s.heading, pageContent: `${s.heading}\n${s.text}` });
    }
  }
  return docs;
}
