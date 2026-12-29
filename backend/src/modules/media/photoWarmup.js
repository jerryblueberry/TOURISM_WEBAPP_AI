/**
 * The website resizes a photo the first time somebody asks for a size, which takes the VPS one to three seconds.
 * This asks first, so visitors always get a finished file. Used after an upload and by every release.
 *
 * Widths are the ones the photo galleries (TrekMedia.js) pick from (`imageSizes` + `deviceSizes` in frontend/next.config.mjs).
 * Order matters: page sizes first, then the full screen preview.
 */
const WIDTHS = [640, 828, 384, 256, 96, 1200, 1920, 2560];
/** Route maps open at quality 90, so small labels stay readable (see TrekMedia.js). */
const MAP_PREVIEW_WIDTHS = [640, 828, 1200, 1920, 2560];

/** The same address the browser asks for: uploads are always requested from the site's own /uploads path. */
export function photoSizeUrls(url, { isMap = false } = {}) {
  const path = String(url || '').match(/^(?:https?:\/\/[^/?#]+)?(\/uploads\/[^?#]+)/i)?.[1];
  if (!path) return [];
  const address = (width, quality) => `/_next/image?url=${encodeURIComponent(path)}&w=${width}&q=${quality}`;
  return [...WIDTHS.map((w) => address(w, 75)), ...(isMap ? MAP_PREVIEW_WIDTHS.map((w) => address(w, 90)) : [])];
}

/** Requests every address. A failed photo is counted and skipped; nothing here can break an upload or a release. */
export async function warmUrls(urls, { site, workers = 1, stopAt = Infinity, request = fetch } = {}) {
  const queue = [...new Set(urls)];
  const total = queue.length;
  let ready = 0;
  let failed = 0;
  const work = async () => {
    while (queue.length && Date.now() < stopAt) {
      try {
        const res = await request(`${site}${queue.shift()}`, {
          headers: { accept: 'image/webp,*/*' },
          signal: AbortSignal.timeout(30_000),
        });
        await res.arrayBuffer();
        if (res.ok) ready += 1;
        else failed += 1;
      } catch {
        failed += 1;
      }
    }
  };
  await Promise.all(Array.from({ length: workers }, work));
  return { total, ready, failed };
}

// Uploads wait in one line, so adding twenty photos never takes the processor away from visitors.
let line = Promise.resolve();

/** Sections whose pages use the shared photo gallery. */
const SCOPES = new Set(['treks', 'tours', 'countries', 'regions', 'travel-info', 'styles', 'blog']);

/** Prepares a newly uploaded gallery photo or route map in the background. Only runs where the site address is set. */
export function warmUpload({ url, folder }, { env = process.env, request = fetch } = {}) {
  const site = env.FRONTEND_INTERNAL_URL?.replace(/\/$/, '');
  const [scope, ...rest] = String(folder || '').split('/');
  const kind = rest.at(-1);
  const shown = SCOPES.has(scope) || (scope === 'general' && rest[0] === 'gallery'); // the second is Admin > Gallery
  if (!site || !shown || kind === 'seo' || kind === 'documents') return line;
  line = line.then(() => warmUrls(photoSizeUrls(url, { isMap: kind === 'itinerary' }), { site, request })).catch(() => {});
  return line;
}
