import { randomBytes } from 'crypto';
import { env } from '../config/env.js';
import { AppError } from '../lib/errors.js';

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const SAFE_EXACT = new Set([
  '/api/auth/login',
  '/api/auth/signup',
  '/api/auth/accept-invite',
  '/api/auth/logout',
  '/api/auth/forgot-password',
  '/api/auth/forgot-password/verify',
  '/api/auth/forgot-password/reset',
  '/api/inquiries',
  '/api/inquiries/whatsapp-click',
  '/api/contact',
  '/api/chatbot/ask',
  '/api/chatbot/ask/stream',
  '/api/chatbot/feedback',
  '/api/chatbot/team',
]);

function isSafePath(path) {
  if (SAFE_EXACT.has(path)) return true;
  if (path === '/api/health' || path.startsWith('/api/health/')) return true;
  if (path.startsWith('/api/chatbot/session/')) return true;
  return false;
}

function usesCookieAuth(req) {
  if (req.cookies?.[env.cookieName]) return true;
  const header = req.get('authorization');
  return !header?.startsWith('Bearer ');
}

/** Same-site admin UI (Next on :3000 → API rewrite). Lax cookies already block cross-site POST. */
function isTrustedBrowserOrigin(req) {
  const origin = req.get('origin');
  if (origin && env.corsOrigins.includes(origin)) return true;
  const referer = req.get('referer');
  if (!referer) return false;
  try {
    return env.corsOrigins.includes(new URL(referer).origin);
  } catch {
    return false;
  }
}

/** Issue double-submit CSRF cookie when missing (readable by frontend). */
export function ensureCsrfCookie(req, res, next) {
  const existing = req.cookies?.[env.csrfCookieName];
  if (!existing) {
    const token = randomBytes(24).toString('hex');
    res.cookie(env.csrfCookieName, token, {
      httpOnly: false,
      sameSite: 'lax',
      secure: env.nodeEnv === 'production',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    req.csrfToken = token;
  } else {
    req.csrfToken = existing;
  }
  next();
}

/**
 * Validate CSRF for cookie-authenticated mutating requests.
 * Accepts: matching x-csrf-token header, OR trusted same-site Origin/Referer
 * (admin Next app + API rewrite).
 */
export function validateCsrf(req, res, next) {
  if (!MUTATING.has(req.method)) return next();
  if (isSafePath(req.path)) return next();
  if (!usesCookieAuth(req)) return next();
  if (!req.cookies?.[env.cookieName]) return next();

  // Preferred: double-submit header
  const cookieToken = req.cookies?.[env.csrfCookieName];
  const headerToken = req.get(env.csrfHeaderName);
  const bodyToken =
    req.body && typeof req.body === 'object' ? req.body._csrf || req.body.csrfToken : null;
  const provided = headerToken || bodyToken;
  if (cookieToken && provided && cookieToken === provided) return next();

  // Fallback: same-site browser admin (gallery / media XHR via localhost:3000)
  if (isTrustedBrowserOrigin(req)) return next();

  return next(new AppError('CSRF token invalid', 403));
}
