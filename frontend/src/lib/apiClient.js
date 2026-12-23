const API_URL =
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:4000/api';

function buildUrl(path, query) {
  const base = API_URL.replace(/\/$/, '');
  const p = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${base}${p}`);
  if (query) {
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    });
  }
  return url.toString();
}

/**
 * Public website content, the same for every visitor. On the server it is kept for 5 minutes, and dropped as soon
 * as an admin changes something (backend/src/lib/refreshSite.js). Everything else is always fetched fresh.
 */
const CONTENT = /^\/(countries|regions|treks|tours|travel-styles|travel-info|activities|categories|blog|gallery|company|menu)(\/|\?|$)/;
const CONTENT_CACHE = { next: { revalidate: 300, tags: ['content'] } };

function cachePolicy(path, { method = 'GET', cache, headers }) {
  if (cache) return { cache };
  const shared = typeof window === 'undefined' && method === 'GET' && !headers && CONTENT.test(path);
  return shared ? CONTENT_CACHE : { cache: 'no-store' };
}

export async function apiFetch(path, options = {}) {
  const { query, headers, body, ...rest } = options;
  const res = await fetch(buildUrl(path, query), {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(headers || {}),
    },
    body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
    ...cachePolicy(path, options),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `API ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export async function apiGet(path, query, options = {}) {
  return apiFetch(path, { ...options, method: 'GET', query });
}

export async function apiMutate(path, method, body, options = {}) {
  return apiFetch(path, { ...options, method, body });
}

export function getApiBaseUrl() {
  return API_URL;
}

/** Prefer Prisma `items`, fall back to legacy `data` / named collections. */
export function listFromResponse(result, ...keys) {
  if (!result || typeof result !== 'object') return [];
  if (Array.isArray(result.items)) return result.items;
  if (Array.isArray(result.data)) return result.data;
  for (const key of keys) {
    if (Array.isArray(result[key])) return result[key];
  }
  return [];
}

/** Prefer Prisma `item`, fall back to legacy `data`. */
export function itemFromResponse(result) {
  if (!result || typeof result !== 'object') return null;
  return result.item ?? (result.data && !Array.isArray(result.data) ? result.data : null);
}

/** @deprecated single-company app — no tenant slug */
export function getTenantSlug() {
  return 'yatra-himalaya';
}

/**
 * Normalize Prisma item → shape closer to old Mongo lean docs.
 * Flattens relation objects so legacy UI can use country/region as slug strings.
 */
export function withMongoId(item) {
  if (!item) return item;
  if (Array.isArray(item)) return item.map(withMongoId);

  const { id, country, region, ...rest } = item;
  const countryObj = typeof country === 'object' && country ? country : null;
  const regionObj = typeof region === 'object' && region ? region : null;
  const countrySlug = countryObj?.slug || (typeof country === 'string' ? country : null) || rest.countrySlug || null;
  const regionSlug = regionObj?.slug || (typeof region === 'string' ? region : null) || null;
  const content =
    rest.content && typeof rest.content === 'object' && !Array.isArray(rest.content)
      ? rest.content
      : {};

  const countryIdValue =
    countryObj
      ? { ...countryObj, _id: countryObj.id || countryObj._id, flag: countryObj.flag || content.flag || rest.flag }
      : rest.countryId;
  const regionIdValue =
    regionObj
      ? { ...regionObj, _id: regionObj.id || regionObj._id }
      : rest.regionId;

  return {
    ...rest,
    id,
    _id: id,
    // Keep slug for URLs; expose human label separately for UI.
    country: countrySlug,
    countryName: countryObj?.name || rest.countryName || rest.countryLabel || '',
    countryLabel: countryObj?.name || rest.countryLabel || rest.countryName || '',
    region: regionSlug,
    countryRef: countryObj || undefined,
    regionRef: regionObj || undefined,
    // Legacy pages often read countryId/regionId as populated objects.
    countryId: countryIdValue,
    regionId: regionIdValue,
    flag: rest.flag || content.flag || countryObj?.flag || '',
    shortDescription: rest.shortDescription || content.shortDescription || '',
    description: rest.description || content.description || rest.overview || rest.summary || '',
    accessibility: rest.accessibility || content.accessibility || 'moderate',
    altitude: rest.altitude || content.altitude || {},
    stats: rest.stats || content.stats || {},
    // Prisma uses durationDays; older UI expects duration.
    duration: rest.duration ?? rest.durationDays ?? content.duration ?? null,
    viewCount: rest.viewCount ?? rest.stats?.viewCount ?? 0,
  };
}
