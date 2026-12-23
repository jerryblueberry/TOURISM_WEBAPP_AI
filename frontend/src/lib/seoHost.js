/**
 * Canonical / robots helpers for multi-tenant host resolution.
 * Primary verified custom domain = indexable canonical.
 * Platform alias / staging = noindex when a custom primary exists.
 */

export function resolveSeoHost({
  requestHost,
  primaryHost,
  platformRoot = process.env.NEXT_PUBLIC_PLATFORM_ROOT || 'localhost',
  isStaging = process.env.NEXT_PUBLIC_NOINDEX === 'true' || process.env.VERCEL_ENV === 'preview',
}) {
  const host = (requestHost || '').toLowerCase().split(':')[0];
  const primary = (primaryHost || '').toLowerCase().split(':')[0];
  const onPlatformAlias =
    host.endsWith(`.${platformRoot}`) || host === platformRoot || host.includes('vercel.app');

  const noindex = Boolean(isStaging || (primary && onPlatformAlias && host !== primary));
  const canonicalHost = primary || host || process.env.NEXT_PUBLIC_SITE_URL?.replace(/^https?:\/\//, '');

  return {
    noindex,
    canonicalHost,
    robots: noindex ? 'noindex, nofollow' : 'index, follow',
  };
}
