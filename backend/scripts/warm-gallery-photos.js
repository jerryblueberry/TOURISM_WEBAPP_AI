/**
 * Prepares every size of the photographs in all public galleries and of the trek route maps. Run by docker/deploy.sh before visitors reach a release.
 * Finished sizes are kept between releases, so only new photos take time.
 */
import { photoSizeUrls, warmUrls } from '../src/modules/media/photoWarmup.js';

const site = (process.env.FRONTEND_INTERNAL_URL || 'http://localhost:3000').replace(/\/$/, '');
const api = `http://127.0.0.1:${process.env.PORT || 4000}/api`;
const stopAt = Date.now() + 5 * 60 * 1000;

async function json(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return res.json();
}

try {
  const { items = [] } = await json(`${api}/treks?limit=100&view=card`);
  const urls = [];
  for (const { slug } of items) {
    try {
      const { gallery, routeImages } = await json(`${site}/content/trek/${encodeURIComponent(slug)}/gallery?lang=en`);
      for (const image of gallery?.images || []) urls.push(...photoSizeUrls(image.url));
      for (const image of routeImages || []) urls.push(...photoSizeUrls(image.url, { isMap: true }));
    } catch (error) {
      console.log(`${slug} skipped: ${error.message}`);
    }
  }

  // Every other gallery on the website: tours, countries, regions, guides, styles, blog posts and standalone collections
  const { items: galleries = [] } = await json(`${api}/gallery?images=full&limit=100`);
  for (const { images = [] } of galleries) for (const image of images) urls.push(...photoSizeUrls(image.url));

  const { total, ready, failed } = await warmUrls(urls, { site, workers: 2, stopAt });
  console.log(`${items.length} treks, ${galleries.length} galleries: ${ready} of ${total} gallery photo sizes ready, ${failed} failed`);
} catch (error) {
  console.log('gallery warm-up skipped:', error.message);
}
