import { apiGet, listFromResponse, withMongoId } from '@/lib/apiClient';

// Machine-readable site summary for AI assistants and LLM crawlers (https://llmstxt.org).
// Built from the live database so it never drifts from the public pages.
// On request, for the same reason as sitemap.js
export const dynamic = 'force-dynamic';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.yatrahimalaya.com').replace(/\/$/, '');

const clean = (text, max = 180) => {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 60))}…`;
};

const link = (label, path, note) => `- [${label}](${SITE_URL}${path})${note ? `: ${clean(note)}` : ''}`;

async function safeList(path, query) {
  try {
    return withMongoId(listFromResponse(await apiGet(path, query)));
  } catch {
    return [];
  }
}

export async function GET() {
  const [countries, regions, treks, tours, posts] = await Promise.all([
    safeList('/countries', { limit: 100 }),
    safeList('/regions', { limit: 200 }),
    safeList('/treks', { limit: 200 }),
    safeList('/tours', { limit: 100 }),
    safeList('/blog', { limit: 100 }),
  ]);

  const visible = (items) => items.filter((i) => i && i.visible !== false && i.slug);
  const lines = [
    '# Yatra Himalaya',
    '',
    '> Yatra Himalaya is a trekking and travel agency based in Kathmandu, Nepal. We plan guided treks, peak climbing, cultural tours and wildlife safaris across the Himalaya, arrange permits and licensed guides, and rent trekking gear from our Kathmandu office.',
    '',
    '## Company',
    '',
    '- Location: Tarkeshwar-11 (Ananda Tole), Kathmandu, Nepal',
    '- Phone: +977-1-4021890 and +977 9851134724',
    `- Website: ${SITE_URL}`,
    '- Services: guided treks, peak climbing, cultural tours, permits and guides, gear rental (sleeping bags, down jackets, poles, boots), office appointments',
    '',
    '## Destinations',
    '',
  ];

  for (const c of visible(countries)) {
    const note = c.meta?.seoDescription || c.shortDescription || c.description;
    lines.push(link(c.name, `/${c.slug}`, note));
  }

  const regionRows = visible(regions);
  if (regionRows.length) {
    lines.push('', '## Regions', '');
    for (const r of regionRows) {
      if (!r.country) continue;
      lines.push(link(`${r.name} (${r.countryName || r.country})`, `/${r.country}/${r.slug}`, r.shortDescription || r.description));
    }
  }

  const trekRows = visible(treks);
  if (trekRows.length) {
    lines.push('', '## Treks', '');
    for (const t of trekRows) {
      if (!t.country || !t.region) continue;
      const level = t.difficulty ? ` (${String(t.difficulty).toLowerCase()})` : '';
      lines.push(link(`${t.title}${level}`, `/${t.country}/${t.region}/${t.slug}`, t.shortDescription || t.description));
    }
  }

  const tourRows = visible(tours);
  if (tourRows.length) {
    lines.push('', '## Tours', '');
    for (const t of tourRows) lines.push(link(t.title, `/tours/${t.slug}`, t.shortDescription || t.description));
  }

  const postRows = visible(posts);
  if (postRows.length) {
    lines.push('', '## Blog', '');
    for (const p of postRows) lines.push(link(p.title, `/blog/${p.slug}`, p.seoEffective?.metaDescription || p.excerpt));
  }

  lines.push(
    '',
    '## More',
    '',
    link('Gear rental catalog', '/resources/gear', 'Rent trekking gear in Kathmandu and send a request online'),
    link('Blog', '/blog', 'Trekking guides, packing lists, permit advice and stories from our Kathmandu team'),
    link('Travel information', '/travel-info', 'Visas, permits, health, packing and planning guides'),
    link('Contact and office visits', '/contact', 'Send an inquiry or book an appointment at the Kathmandu office'),
    link('Sitemap', '/sitemap.xml'),
    ''
  );

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
