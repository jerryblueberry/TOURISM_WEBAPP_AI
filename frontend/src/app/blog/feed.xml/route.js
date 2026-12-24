import { apiGet, listFromResponse } from '@/lib/apiClient';
import { SITE_URL, absoluteUrl } from '@/lib/blogPublic';

// RSS 2.0 feed of the newest published posts (readers, aggregators and AI crawlers pick this up).
// On request, for the same reason as sitemap.js
export const dynamic = 'force-dynamic';

const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export async function GET() {
  let posts = [];
  try {
    posts = listFromResponse(await apiGet('/blog', { limit: 30, view: 'card' }));
  } catch {
    posts = [];
  }

  const items = posts
    .filter((p) => p.slug && p.title)
    .map((p) => {
      const url = `${SITE_URL}/blog/${p.slug}`;
      const description = p.seoEffective?.metaDescription || p.excerpt || '';
      const image = absoluteUrl(p.seoEffective?.ogImage || p.featuredImage);
      return [
        '    <item>',
        `      <title>${esc(p.title)}</title>`,
        `      <link>${esc(url)}</link>`,
        `      <guid isPermaLink="true">${esc(url)}</guid>`,
        p.publishedAt ? `      <pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate>` : '',
        p.category ? `      <category>${esc(p.category)}</category>` : '',
        `      <description>${esc(description)}</description>`,
        image ? `      <enclosure url="${esc(image)}" type="image/jpeg" length="0" />` : '',
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Yatra Himalaya Blog</title>
    <link>${SITE_URL}/blog</link>
    <description>Trekking guides, packing lists, permit advice and stories from Kathmandu.</description>
    <language>en</language>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
