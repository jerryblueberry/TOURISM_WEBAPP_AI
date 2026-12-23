/**
 * Sentry initialization stub — install @sentry/node when wiring production.
 */
let sdk = null;

export async function initSentry() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return null;

  try {
    const Sentry = await import('@sentry/node');
    Sentry.init({
      dsn,
      environment: process.env.NODE_ENV || 'development',
      tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE || 0.1),
    });
    sdk = Sentry;
    return Sentry;
  } catch {
    console.warn('[sentry] SENTRY_DSN set but @sentry/node not installed — logging only');
    return null;
  }
}

export function captureException(err, context) {
  if (!process.env.SENTRY_DSN) return;
  console.error('[sentry:stub]', err?.message || err, context || '');
}