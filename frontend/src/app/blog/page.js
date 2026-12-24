import { cookies } from 'next/headers';
import { apiGet, listFromResponse } from '@/lib/apiClient';
import { serializeForClient } from '@/lib/serialization';
import { getLanguageFromCookies } from '@/lib/translationHelpers';
import { generateMetadata as generateSEOMetadata, generateBreadcrumbSchema } from '@/lib/seo';
import StructuredData from '@/app/components/StructuredData';
import { BLOG_CATEGORIES } from '@tourism/shared';
import CompactAppealingNavbar from '@/app/components/CompactAppealingNavbar';
import Footer from '@/app/components/Footer';
import BlogListClient from './BlogListClient';

const PAGE_SIZE = 9;

// Kept inline (not read from the translation JSON) so the server bundle never depends on it.
const META = {
  en: {
    title: 'Nepal Trekking Blog: Guides and Tips',
    description: 'Practical trekking guides, packing lists, permit advice and travel stories from the Yatra Himalaya team in Kathmandu.',
  },
  fr: {
    title: 'Blog trek Népal : guides et conseils',
    description: "Guides de trek pratiques, listes d'équipement, conseils sur les permis et récits de voyage de l'équipe Yatra Himalaya à Katmandou.",
  },
};

const validCategory = (v) => (typeof v === 'string' && BLOG_CATEGORIES.some((c) => c.value === v) ? v : '');
const pageNumber = (v) => Math.max(1, parseInt(Array.isArray(v) ? v[0] : v, 10) || 1);

export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  const language = getLanguageFromCookies(await cookies());
  const meta = META[language] || META.en;
  const category = validCategory(params?.category);
  const page = pageNumber(params?.page);
  // Filtered and paged views are thin duplicates of the main list: keep them out of the index.
  return generateSEOMetadata({
    title: meta.title,
    description: meta.description,
    keywords: ['nepal trekking blog', 'trekking tips nepal', 'everest base camp packing list', 'best time to trek nepal'],
    url: '/blog',
    canonical: '/blog',
    noindex: Boolean(category) || page > 1,
  });
}

async function safe(promise, fallback) {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}

export default async function BlogPage({ searchParams }) {
  const params = await searchParams;
  const category = validCategory(params?.category);
  const page = pageNumber(params?.page);
  const showFeatured = !category && page === 1;

  // Cards only: the article body stays on the post page, so the list stays small as posts are added.
  const card = { view: 'card' };
  const [featuredRes, catsRes] = await Promise.all([
    showFeatured ? safe(apiGet('/blog', { ...card, featured: 'true', limit: 1 }), null) : Promise.resolve(null),
    safe(apiGet('/blog/categories'), null),
  ]);
  const featured = listFromResponse(featuredRes)[0] || null;
  const listRes = await safe(
    apiGet('/blog', { ...card, limit: PAGE_SIZE, page, category, ...(featured ? { exclude: featured.id } : {}) }),
    null
  );
  const posts = listFromResponse(listRes);
  const total = listRes?.total ?? posts.length;
  const categories = Array.isArray(catsRes?.data) ? catsRes.data : [];

  const structuredData = [
    generateBreadcrumbSchema([
      { name: 'Home', url: '/' },
      { name: 'Blog', url: '/blog' },
    ]),
  ];

  return (
    <>
      <StructuredData data={structuredData} />
      <CompactAppealingNavbar />
      <BlogListClient
        posts={serializeForClient(posts)}
        featured={featured ? serializeForClient(featured) : null}
        total={total}
        page={page}
        pageSize={PAGE_SIZE}
        category={category}
        categories={categories}
      />
      <Footer />
    </>
  );
}
