const SKIP = new Set([
  'admin',
  'api',
  'blog',
  'styles',
  'travel-info',
  'tours',
  'contact',
  'about',
  'gallery',
  'treks',
  'resources',
  'legal',
  'activities',
]);

const PAGE_FOLLOW_UPS = {
  trek: [
    'How difficult is this trek?',
    'What is the best season for this trek?',
    'How many days is this trek?',
  ],
  tour: [
    'How long is this tour?',
    'What is included in this tour?',
    'What is the best time for this tour?',
  ],
  region: [
    'Which treks are in this region?',
    'What is the best season here?',
    'How do I reach this region?',
  ],
  country: [
    'Which treks do you offer here?',
    'What is the best season to visit?',
    'Where is your office?',
  ],
};

export function pageFollowUps(page) {
  return PAGE_FOLLOW_UPS[page?.kind] || [
    'Which trek is best for beginners?',
    'Where is your office?',
    'Can I book an office visit?',
  ];
}

/** Read the public page the traveler is looking at, so answers and suggestions stay on that page. */
export function parsePagePath(path) {
  const clean = String(path || '')
    .split('?')[0]
    .replace(/\/+$/, '') || '/';
  const parts = clean.split('/').filter(Boolean);

  if (!parts.length) return { kind: 'home', slug: null, path: '/', trekSlug: null };
  if (parts[0] === 'tours' && parts[1]) {
    return { kind: 'tour', slug: parts[1], path: `/tours/${parts[1]}`, trekSlug: null };
  }
  if (parts[0] === 'blog' && parts[1]) {
    return { kind: 'blog', slug: parts[1], path: `/blog/${parts[1]}`, trekSlug: null };
  }
  if (parts[0] === 'travel-info' && parts[1]) {
    return { kind: 'travelInfo', slug: parts[1], path: `/travel-info/${parts[1]}`, trekSlug: null };
  }
  if (parts[0] === 'styles' && parts[1]) {
    return { kind: 'style', slug: parts[1], path: `/styles/${parts[1]}`, trekSlug: null };
  }
  if (parts[0] === 'tours') {
    return { kind: 'tours', slug: null, path: '/tours', trekSlug: null };
  }
  if (parts.length === 3 && !SKIP.has(parts[0])) {
    return { kind: 'trek', slug: parts[2], path: clean, trekSlug: parts[2] };
  }
  if (parts.length === 2 && !SKIP.has(parts[0])) {
    return { kind: 'region', slug: parts[1], path: clean, trekSlug: null };
  }
  if (parts.length === 1 && !SKIP.has(parts[0])) {
    return { kind: 'country', slug: parts[0], path: clean, trekSlug: null };
  }
  return { kind: 'page', slug: parts[parts.length - 1] || null, path: clean, trekSlug: null };
}

export function pageHint(page) {
  if (!page?.path || page.kind === 'home') return '';
  const label = page.slug ? page.slug.replace(/-/g, ' ') : page.path;
  return `The traveler is currently viewing the ${page.kind} page "${label}" (${page.path}). Prefer facts about that page when the question is about "this" trip, and write follow-up questions in the traveler's own words.`;
}
