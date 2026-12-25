import { cache } from 'react';
import { getApiBaseUrl } from './apiClient';

const MAX_DESTINATIONS = 6;

/** Live menu data. Refreshed after every admin change; a slow or failed API returns {} so callers just show less. */
export const getMenu = cache(async function getMenu(path) {
  try {
    const res = await fetch(`${getApiBaseUrl().replace(/\/$/, '')}/menu/${path}`, {
      next: { revalidate: 300, tags: ['content', 'menu'] },
      signal: AbortSignal.timeout(3000),
    });
    return res.ok ? await res.json() : {};
  } catch (error) {
    console.error(`Footer: could not load ${path}:`, error.message);
    return {};
  }
});

/**
 * Footer links, taken from Admin > Menu and the published regions.
 * Loaded on the server so the links are in the page HTML, and trimmed to what the footer shows.
 */
export const getFooterData = cache(async function getFooterData() {
  const [menu, places, about] = await Promise.all([
    getMenu('headers'),
    getMenu('destinations'),
    getMenu('dropdown/company'),
  ]);
  const headers = menu.headers || [];

  const destinations = (places.destinations || [])
    .flatMap((country) => country.regions || [])
    .filter((region) => region.href && region.trekCount + region.tourCount > 0)
    .sort((a, b) => Number(b.featured) - Number(a.featured) || b.trekCount + b.tourCount - (a.trekCount + a.tourCount))
    .slice(0, MAX_DESTINATIONS)
    .map(({ name, title, href, translations }) => ({ title: name || title, titleFr: translations?.fr?.name || null, href }));

  const explore = headers.filter((h) => h.href).map(({ title, titleFr, href }) => ({ title, titleFr: titleFr || null, href }));

  // The About section can be switched off in Admin > Menu
  const showAbout = headers.length === 0 || headers.some((h) => h.type === 'company');
  const company = showAbout
    ? (about.data || [])
        .flatMap((group) => group.items || [])
        .filter((item) => item.href)
        .map(({ title, href, i18n }) => ({ title, titleFr: i18n?.fr?.title || null, href }))
    : [];

  return { destinations, explore, company };
});
