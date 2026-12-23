import { AppError } from '../lib/errors.js';

/**
 * Small sliding-window rate limiter (per process) for burst protection.
 * Durable / multi-instance limits (per-day, per-email) are enforced in the DB by the service layer.
 *
 *   router.post('/', createRateLimiter({ windowMs: 60_000, max: 10 }), handler)
 */
export function createRateLimiter({
  windowMs = 60_000,
  max = 10,
  keyFn = (req) => req.ip || 'unknown',
  message = 'Too many requests. Please try again shortly.',
} = {}) {
  const hits = new Map(); // key -> number[] (timestamps)

  const sweep = setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [key, stamps] of hits) {
      const fresh = stamps.filter((t) => t > cutoff);
      if (fresh.length) hits.set(key, fresh);
      else hits.delete(key);
    }
  }, Math.max(windowMs, 30_000));
  sweep.unref?.();

  return function rateLimit(req, res, next) {
    const now = Date.now();
    const key = keyFn(req);
    const stamps = (hits.get(key) || []).filter((t) => t > now - windowMs);

    if (stamps.length >= max) {
      const retryAfter = Math.max(1, Math.ceil((stamps[0] + windowMs - now) / 1000));
      res.set('Retry-After', String(retryAfter));
      return next(new AppError(message, 429, { code: 'RATE_LIMITED', retryAfter }));
    }

    stamps.push(now);
    hits.set(key, stamps);
    next();
  };
}
