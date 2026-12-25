import { ingestKnowledge } from './ingest.js';

/**
 * Keeps the assistant in step with the website without anyone pressing "Update".
 * When an admin saves, publishes or deletes a trek, region, blog post, ..., the matching kind of content is
 * re-read about half a minute later (edits made in quick succession are combined into one update).
 */
const ROUTES = [
  ['/treks', 'trek'],
  ['/regions', 'region'],
  ['/countries', 'country'],
  ['/tours', 'tour'],
  ['/blog', 'blog'],
  ['/travel-info', 'travelInfo'],
  ['/travel-styles', 'style'],
  ['/rentals/admin/gear', 'gear'],
];

/** '/treks/abc/itinerary' -> 'trek'. Anything else -> null. */
export function typeForPath(path) {
  const p = String(path || '').split('?')[0];
  for (const [prefix, type] of ROUTES) {
    if (p === prefix || p.startsWith(`${prefix}/`)) return type;
  }
  return null;
}

export function createAutoLearner({ ingest = ingestKnowledge, delayMs = 30000, setTimer = setTimeout, clearTimer = clearTimeout, log = console } = {}) {
  const pending = new Set();
  let timer = null;
  let running = false;

  async function run() {
    timer = null;
    if (running) {
      timer = setTimer(run, delayMs);
      return;
    }
    const types = [...pending];
    pending.clear();
    if (!types.length) return;
    running = true;
    try {
      await ingest({ entityTypes: types });
    } catch (err) {
      log.error?.('[auto-learn] failed', err.message);
    } finally {
      running = false;
    }
  }

  return {
    schedule(type) {
      if (!type) return;
      pending.add(type);
      if (timer) clearTimer(timer);
      timer = setTimer(run, delayMs);
      timer.unref?.();
    },
    pending: () => [...pending],
    isRunning: () => running,
    flush: run,
  };
}

export const autoLearner = createAutoLearner();

/** Express middleware: after a successful admin write to a content route, schedule a re-read. */
export function autoLearnMiddleware(learner = autoLearner) {
  return (req, res, next) => {
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
    const path = req.originalUrl.split('?')[0].replace(/^\/api/, '');
    // A tab draft is not saved yet, so the assistant has nothing new to learn.
    if (path.endsWith('/admin/fill-tab')) return next();
    const type = typeForPath(path);
    if (type) {
      res.on('finish', () => {
        if (res.statusCode < 300 && req.admin && process.env.NODE_ENV !== 'test') learner.schedule(type);
      });
    }
    next();
  };
}
