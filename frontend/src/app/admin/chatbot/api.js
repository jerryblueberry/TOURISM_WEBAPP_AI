import { csrfHeadersAsync } from '@/lib/csrf';
import { describeApiError } from '@/hooks/useEntityGallery';

export const BASE = '/api/chatbot/admin';

/** Write to the chatbot admin API. Throws an Error with `.fields` for form problems. */
export async function send(method, path, body, fallback = 'Something went wrong') {
  const res = await fetch(`${BASE}${path}`, {
    method,
    credentials: 'include',
    headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(describeApiError(out, fallback));
    err.fields = out.details?.fields || null;
    err.status = res.status;
    throw err;
  }
  return out;
}

export function timeAgo(iso) {
  if (!iso) return 'never';
  const secs = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (secs < 60) return 'just now';
  if (secs < 3600) return `${Math.floor(secs / 60)} min ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)} h ago`;
  const d = Math.floor(secs / 86400);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}
