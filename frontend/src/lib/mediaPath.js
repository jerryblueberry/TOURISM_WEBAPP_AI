/**
 * Uploaded photos are stored as absolute URLs (localhost or the public site).
 * The image optimizer reads a same-origin /uploads path on the local network,
 * so the page does not ask the VPS to fetch its own public address again.
 */
export function mediaPath(url) {
  if (!url || typeof url !== 'string') return url || '';
  const trimmed = url.trim();
  const match = trimmed.match(/^(?:https?:\/\/[^/?#]+)?(\/uploads\/[^?#]*)/i);
  return match ? match[1] : trimmed;
}

/** File names and stock ids are poor alt text; use the trek name instead. */
export function photoAlt(alt, fallback) {
  const text = typeof alt === 'string' ? alt.trim() : '';
  if (!text || /^photo[-_]/i.test(text) || /\.(webp|jpe?g|png|gif)$/i.test(text)) return fallback || '';
  return text;
}
