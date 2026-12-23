import { analyseRobots, parseSitemapUrls } from '@tourism/shared';

/**
 * Reads the live public website from the browser (same origin, so no extra server code) and turns each
 * page into plain "facts" that @tourism/shared judges. Rules live in the shared package.
 */

function ldTypes(doc) {
  const types = new Set();
  const visit = (node) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) return node.forEach(visit);
    const t = node['@type'];
    if (t) (Array.isArray(t) ? t : [t]).forEach((x) => types.add(String(x)));
    if (node['@graph']) visit(node['@graph']);
  };
  doc.querySelectorAll('script[type="application/ld+json"]').forEach((s) => {
    try {
      visit(JSON.parse(s.textContent || ''));
    } catch {
      /* invalid JSON-LD counts as missing */
    }
  });
  return [...types];
}

export function extractFacts(html, status) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  // <noscript> is parsed as real markup here, but browsers with scripts on never show it.
  doc.querySelectorAll('noscript').forEach((n) => n.remove());
  const meta = (selector) => doc.querySelector(selector)?.getAttribute('content') || '';
  const robots = meta('meta[name="robots"]').toLowerCase();
  const visibleImages = [...doc.querySelectorAll('img')].filter((img) => !img.closest('[aria-hidden="true"]'));
  return {
    status,
    title: doc.querySelector('title')?.textContent || '',
    description: meta('meta[name="description"]'),
    h1Count: doc.querySelectorAll('h1').length,
    canonical: doc.querySelector('link[rel="canonical"]')?.getAttribute('href') || '',
    jsonLdTypes: ldTypes(doc),
    ogImage: meta('meta[property="og:image"]'),
    noindex: robots.includes('noindex'),
    imagesWithoutAlt: visibleImages.filter((img) => !img.hasAttribute('alt')).length,
  };
}

async function fetchText(path, signal) {
  const res = await fetch(path, { credentials: 'same-origin', cache: 'no-store', signal });
  const text = await res.text().catch(() => '');
  return { ok: res.ok, status: res.status, text };
}

/** robots.txt + sitemap.xml. Returns the site basics and the page paths to scan. */
export async function loadSiteBasics(signal) {
  const [robotsRes, sitemapRes] = await Promise.all([
    fetchText('/robots.txt', signal).catch(() => ({ ok: false, status: 0, text: '' })),
    fetchText('/sitemap.xml', signal).catch(() => ({ ok: false, status: 0, text: '' })),
  ]);
  const robots = robotsRes.ok ? analyseRobots(robotsRes.text) : null;
  const urls = sitemapRes.ok ? parseSitemapUrls(sitemapRes.text) : [];
  const paths = [];
  for (const u of urls) {
    try {
      const p = new URL(u, window.location.origin).pathname || '/';
      if (!paths.includes(p)) paths.push(p);
    } catch {
      /* skip malformed entry */
    }
  }
  return {
    robots: { found: robotsRes.ok, ...(robots || { blocksAll: false, hasSitemap: false }) },
    sitemap: { found: sitemapRes.ok, count: paths.length },
    https: window.location.protocol === 'https:',
    local: ['localhost', '127.0.0.1'].includes(window.location.hostname),
    paths,
  };
}

/** Fetches pages a few at a time. `onProgress(done, total)` after each page. */
export async function scanPages(paths, { signal, onProgress, concurrency = 4 } = {}) {
  const out = new Array(paths.length);
  let next = 0;
  let done = 0;
  async function worker() {
    while (next < paths.length) {
      const i = next++;
      if (signal?.aborted) return;
      try {
        let { status, text } = await fetchText(paths[i], signal);
        let facts = extractFacts(text, status);
        // A page that is still compiling or warming up can answer with a half-built shell. Look once more
        // before reporting a missing title or heading.
        if (!facts.title || facts.h1Count === 0 || status >= 400) {
          await new Promise((r) => setTimeout(r, 800));
          ({ status, text } = await fetchText(paths[i], signal));
          facts = extractFacts(text, status);
        }
        out[i] = { path: paths[i], facts };
      } catch (e) {
        if (e?.name === 'AbortError') return;
        out[i] = {
          path: paths[i],
          facts: { status: 0, title: '', description: '', h1Count: 0, canonical: '', jsonLdTypes: [], ogImage: '', noindex: false, imagesWithoutAlt: 0 },
        };
      }
      done += 1;
      onProgress?.(done, paths.length);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, paths.length) }, worker));
  return out.filter(Boolean);
}
