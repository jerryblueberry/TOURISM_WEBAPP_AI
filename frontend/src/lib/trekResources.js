import { mediaPath } from '@/lib/mediaPath';

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const arr = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (typeof v === 'string' ? v.trim() : '');

/** Accept only web links and paths on this site. */
export function safeResourceUrl(value) {
  const raw = str(isObj(value) ? value.url || value.href : value);
  if (!raw || /[\u0000-\u001f\u007f\\]/.test(raw)) return '';
  if (raw.startsWith('/')) return raw.startsWith('//') ? '' : raw;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    if (url.username || url.password) return '';
    return url.href;
  } catch {
    return '';
  }
}

function videoPlayer(href) {
  const url = new URL(href, 'https://site.invalid');
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const parts = url.pathname.split('/').filter(Boolean);

  if (['youtube.com', 'm.youtube.com', 'youtu.be', 'youtube-nocookie.com'].includes(host)) {
    let id = '';
    if (host === 'youtu.be') id = parts[0] || '';
    else if (parts[0] === 'watch') id = url.searchParams.get('v') || '';
    else if (['embed', 'shorts', 'live'].includes(parts[0])) id = parts[1] || '';
    if (/^[\w-]{11}$/.test(id)) {
      return { type: 'iframe', provider: 'YouTube', src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` };
    }
  }

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const index = host === 'player.vimeo.com' && parts[0] === 'video' ? 1 : 0;
    const id = parts[index] || '';
    if (/^\d+$/.test(id)) {
      const hash = url.searchParams.get('h') || parts[index + 1] || '';
      const query = /^[a-zA-Z0-9]+$/.test(hash) ? `&h=${hash}` : '';
      return { type: 'iframe', provider: 'Vimeo', src: `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1${query}` };
    }
  }

  if (/\.(mp4|webm|ogg|ogv)$/i.test(url.pathname)) return { type: 'file', provider: '', src: href };
  return null;
}

function resource(value, kind) {
  const safe = safeResourceUrl(value);
  if (!safe) return null;
  const item = isObj(value) ? value : {};
  let href = safe;
  // Uploaded files are served from this site, including files saved with an older host.
  const upload = safe.match(/^(?:https?:\/\/[^/?#]+)?(\/uploads\/[^?#]*)([?#].*)?$/i);
  if (upload) href = `${mediaPath(upload[1])}${upload[2] || ''}`;

  const url = new URL(href, 'https://site.invalid');
  const local = href.startsWith('/');
  const extension = (url.pathname.match(/\.([a-z0-9]{2,5})$/i)?.[1] || '').toLowerCase();
  const size = Number(item.size || item.bytes) || 0;
  return {
    kind,
    href,
    local,
    host: local ? '' : url.hostname.replace(/^www\./, ''),
    title: str(item.title) || (kind === 'document' ? str(item.name) : ''),
    description: str(item.description),
    format: extension || str(item.format).toLowerCase(),
    size: size > 0 ? size : 0,
  };
}

/** Public documents, videos and links for a trek, with empty, unsafe and repeated entries removed. */
export function getTrekResources(trek = {}) {
  const seen = new Set();
  const groups = { documents: [], videos: [], maps: [], links: [] };
  const add = (group, value, kind) => {
    const item = resource(value, kind);
    if (!item || seen.has(item.href)) return;
    if (group === 'videos') {
      item.player = videoPlayer(item.href);
      if (item.player && seen.has(item.player.src)) return;
      if (item.player) seen.add(item.player.src);
    }
    seen.add(item.href);
    groups[group].push(item);
  };

  const external = isObj(trek.externalLinks) ? trek.externalLinks : {};
  add('documents', trek.detailedItineraryPdf, 'itinerary');
  add('documents', trek.equipment?.packingList, 'packing');
  for (const doc of arr(trek.documents)) add('documents', doc, 'document');
  for (const video of arr(trek.videos)) add('videos', video, 'video');
  add('videos', external.video, 'video');
  for (const map of arr(trek.maps)) add('maps', map, 'map');
  for (const kind of ['blog', 'photos', 'reviews', 'booking']) add('links', external[kind], kind);

  groups.documents = groups.documents.map((doc) => {
    if (doc.kind !== 'itinerary') return doc;
    const base = String(trek.slug || 'trek').replace(/[^a-z0-9-]/gi, '') || 'trek';
    return { ...doc, format: 'pdf', filename: `${base}-itinerary.pdf` };
  });
  return groups;
}

export const hasTrekResources = (resources) =>
  Boolean(resources && ['documents', 'videos', 'maps', 'links'].some((key) => arr(resources[key]).length > 0));
