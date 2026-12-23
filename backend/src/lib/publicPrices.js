import { env } from '../config/env.js';

/**
 * Keeps our own prices off the public site while admins still see and edit them.
 * Turn prices back on with SHOW_PUBLIC_PRICES=true. Government fees (visas, permits) are not affected.
 */

const PRICE_KEYS = new Set([
  'price',
  'priceFrom',
  'priceUpTo',
  'pricePrivate',
  'privatePrice',
  'priceNotes',
  'priceRange',
  'seasonalPricing',
  'groupDiscounts',
  'earlyBirdDiscount',
  'dailyRate',
  'deposit',
  'estimatedTotal',
  'lineTotal',
]);

/** What may stay inside a `pricing` object: what a trip covers, not what it costs. */
const PRICING_KEEP = ['priceIncludes', 'priceExcludes', 'cancellationPolicy'];

const isPlain = (v) => v !== null && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype;

export function withoutPrices(value) {
  if (Array.isArray(value)) return value.map(withoutPrices);
  if (!isPlain(value)) return value;
  const out = {};
  for (const [key, v] of Object.entries(value)) {
    if (PRICE_KEYS.has(key)) continue;
    if (key === 'pricing') {
      if (isPlain(v)) out.pricing = Object.fromEntries(PRICING_KEEP.filter((k) => k in v).map((k) => [k, v[k]]));
      continue;
    }
    out[key] = withoutPrices(v);
  }
  return out;
}

// "priceFrom: 89", "Price from: USD 1450", "Pricing currency: USD", "Rental price: ...", "Refundable deposit: ..."
const PRICE_LINE = /^\s*(price|pricing|private ?price|rental price|(refundable )?deposit|currency|discount)[a-z ]*\b/i;
const COVERS_LINE = /^\s*(pricing )?(price ?(includes|excludes)|cancellation ?policy)/i;

/**
 * Removes price lines from the chatbot's notes (see chatbot/ingest/loaders.js for their format).
 * What a trip includes and excludes stays.
 */
export function withoutPriceLines(text) {
  return String(text || '')
    .split('\n')
    .filter((line) => !PRICE_LINE.test(line) || COVERS_LINE.test(line))
    .map((line) => (/^\s*departure\b/i.test(line) ? line.replace(/,\s*[A-Z]{3}\s+(TBD|[\d.,]+)/, '') : line))
    .join('\n');
}

/** Express middleware: every JSON response loses its prices unless a signed-in admin asked for it. */
export function hidePublicPrices(req, res, next) {
  if (env.showPublicPrices) return next();
  const json = res.json.bind(res);
  res.json = (body) => {
    if (req.admin) return json(body);
    // An admin form with an expired login must not load a copy without prices and then save it.
    if (req.query.admin === 'true' && res.statusCode < 400) {
      res.status(401);
      return json({ success: false, error: 'Please sign in again' });
    }
    return json(withoutPrices(body));
  };
  next();
}
