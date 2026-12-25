import { clearCdnPages } from './cdnCache.js';

/**
 * The website keeps content in its cache so pages open fast. After any successful admin change this tells it
 * to drop that cache, so edits show on the next page view instead of when the cache expires (5 minutes).
 */
const WRITES = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

async function refreshSite() {
  const site = (process.env.FRONTEND_INTERNAL_URL || 'http://localhost:3000').replace(/\/$/, '');
  try {
    const res = await fetch(`${site}/api/revalidate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tag: 'content' }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch (error) {
    console.warn('[site-cache] could not refresh the website:', error.message);
  }
  clearCdnSoon();
}

// After the website's own cache, or Cloudflare would fetch the old page again. Saving often comes in bursts
// (reordering, bulk edits) and Cloudflare limits how often it can be asked, so a burst is one request.
let timer;
function clearCdnSoon() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    clearCdnPages().catch((error) => console.warn('[site-cache] could not clear Cloudflare:', error.message));
  }, 1000);
  timer.unref();
}

/** Draft endpoints write no public content, so the website cache can stay as it is. */
export function isDraftOnlyWrite(req) {
  const path = String(req.originalUrl || req.url || '').split('?')[0];
  return path.endsWith('/admin/fill-tab');
}

export function refreshSiteMiddleware(refresh = refreshSite) {
  return (req, res, next) => {
    if (WRITES.has(req.method) && !isDraftOnlyWrite(req)) {
      res.on('finish', () => {
        if (res.statusCode < 300 && req.admin) refresh();
      });
    }
    next();
  };
}
