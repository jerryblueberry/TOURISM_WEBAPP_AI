import { getTenantSlug } from './apiClient';

/**
 * Host/tenant-aware cache tags for Next.js revalidation.
 * Example: tenant:yatra-himalaya:trek:everest-base-camp
 */
export function tenantTag(parts = []) {
  const slug = getTenantSlug();
  return ['tenant', slug, ...parts].filter(Boolean).join(':');
}

export function trekCacheTags(slug) {
  return [tenantTag(['trek', slug]), tenantTag(['treks']), 'treks'];
}

export function hostCacheKey(host, ...parts) {
  const h = (host || 'default').toLowerCase().split(':')[0];
  return [h, ...parts].filter(Boolean).join(':');
}
