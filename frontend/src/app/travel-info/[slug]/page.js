import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import { apiGet, withMongoId, itemFromResponse, listFromResponse } from '@/lib/apiClient';
import { getGalleryData } from '@/lib/menuHelper';
import { generateMetadata as generateSEOMetadata, generateBreadcrumbSchema, generateSEOTitle, generateSEODescription } from '@/lib/seo';
import StructuredData from '@/app/components/StructuredData';
import { getTranslatedTravelInfo } from '@/lib/translationHelpers/travelInfo';
import { getLanguageFromCookies } from '@/lib/translationHelpers';
import { serializeForClient } from '@/lib/serialization';
import { normalizeTrekMedia } from '@tourism/shared';
import { withStaticParams } from '@/lib/staticParams';
import Footer from '@/app/components/Footer';
import TravelInfoPageClient from './TravelInfoPageClient';

export const dynamicParams = true;

async function safeApiGet(path, query) {
  try {
    return await apiGet(path, query);
  } catch (err) {
    if (err?.status === 404) return null;
    throw err;
  }
}

async function loadGuide(slug) {
  const res = await safeApiGet(`/travel-info/${slug}`);
  const guide = withMongoId(itemFromResponse(res));
  // The API only returns published, visible guides to the public; keep the check as a safety net.
  if (!guide || guide.visible === false || guide.status !== 'PUBLISHED') return null;
  return guide;
}

export async function generateStaticParams() {
  return withStaticParams(async () => {
    const data = await apiGet('/travel-info', { limit: 100, view: 'card' });
    return withMongoId(listFromResponse(data))
      .map((g) => ({ slug: g.slug }))
      .filter((row) => row.slug);
  });
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const language = getLanguageFromCookies(await cookies());
  const guide = await loadGuide(slug);
  if (!guide) return { title: 'Travel guide not found', robots: { index: false } };

  const t = getTranslatedTravelInfo(guide, language);
  const title = generateSEOTitle(t.seo?.metaTitle || t.title);
  const description = generateSEODescription(t.seo?.metaDescription || t.shortDescription || t.description || `${t.title} - Yatra Himalaya`, [t.title, 'nepal travel']);
  const keywords = t.seo?.keywords?.length ? t.seo.keywords : [t.title, guide.category, 'travel info', 'nepal', 'himalaya'];
  const image = guide.seo?.ogImage?.url || guide.heroImage?.url;

  return generateSEOMetadata({
    title,
    description,
    keywords,
    image,
    url: `/travel-info/${slug}`,
    type: 'article',
    canonical: guide.seo?.canonicalUrl || `/travel-info/${slug}`,
    publishedTime: guide.createdAt ? new Date(guide.createdAt).toISOString() : undefined,
    modifiedTime: guide.updatedAt ? new Date(guide.updatedAt).toISOString() : undefined,
  });
}

export default async function TravelInfoPage({ params }) {
  const { slug } = await params;
  const language = getLanguageFromCookies(await cookies());

  const guide = await loadGuide(slug);
  if (!guide) notFound();

  const [allRes, countriesRes, galleryRes] = await Promise.all([
    apiGet('/travel-info', { limit: 100, view: 'card' }),
    guide.countryIds?.length ? apiGet('/countries', { limit: 100, view: 'card' }) : Promise.resolve(null),
    getGalleryData({ entityType: 'travelInfo', entityId: guide.id }),
  ]);

  const related = withMongoId(listFromResponse(allRes))
    .filter((g) => g.id !== guide.id)
    .sort((a, b) => Number(b.category === guide.category) - Number(a.category === guide.category))
    .slice(0, 4);
  const wanted = new Set(guide.countryIds || []);
  const countries = withMongoId(listFromResponse(countriesRes))
    .filter((c) => wanted.has(c.id))
    .map((c) => ({ id: c.id, name: c.name, slug: c.slug, translations: c.translations }));
  const gallery = galleryRes?.success && galleryRes.data?.length > 0 ? galleryRes.data[0] : null;

  const t = getTranslatedTravelInfo(guide, language);
  const url = `/travel-info/${slug}`;
  const structuredData = [
    generateBreadcrumbSchema([
      { name: 'Home', url: '/' },
      { name: 'Travel Info', url: '/travel-info' },
      { name: t.title, url },
    ]),
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: t.title,
      description: t.shortDescription || undefined,
      image: guide.heroImage?.url || undefined,
      datePublished: guide.createdAt ? new Date(guide.createdAt).toISOString() : undefined,
      dateModified: guide.updatedAt ? new Date(guide.updatedAt).toISOString() : undefined,
      author: { '@type': 'Organization', name: 'Yatra Himalaya' },
      publisher: { '@type': 'Organization', name: 'Yatra Himalaya' },
      mainEntityOfPage: url,
    },
    ...(t.faqs?.length
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: t.faqs
              .filter((f) => f.question && f.answer)
              .map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
          },
        ]
      : []),
  ];

  return (
    <>
      <StructuredData data={structuredData} />
      <TravelInfoPageClient
        guide={serializeForClient(guide)}
        related={serializeForClient(related)}
        countries={serializeForClient(countries)}
        photos={gallery?.images?.length ? serializeForClient(gallery.images) : []}
        photoSettings={normalizeTrekMedia('photos', guide.mediaDisplay?.photos, gallery?.settings)}
      />
      <Footer />
    </>
  );
}
