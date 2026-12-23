/** Read CSRF double-submit token from cookie (set by API). */
export function getCsrfToken() {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

export function csrfHeaders(extra = {}) {
  const token = getCsrfToken();
  return token ? { ...extra, 'x-csrf-token': token } : extra;
}

/**
 * Ensure a CSRF cookie+token exist (via /api/auth/csrf).
 * Call before mutating FormData/XHR uploads.
 * @param {{ force?: boolean }} [opts] force refresh from server
 */
export async function ensureCsrfToken(opts = {}) {
  let token = opts.force ? '' : getCsrfToken();
  if (token) return token;
  try {
    const res = await fetch('/api/auth/csrf', { credentials: 'include', cache: 'no-store' });
    const data = await res.json().catch(() => ({}));
    token = data.csrfToken || getCsrfToken();
  } catch {
    token = getCsrfToken();
  }
  return token || '';
}

export async function csrfHeadersAsync(extra = {}) {
  const token = await ensureCsrfToken();
  return token ? { ...extra, 'x-csrf-token': token } : { ...extra };
}
