import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import { apiGet, withMongoId, itemFromResponse, listFromResponse } from '@/lib/apiClient';
import { getGalleryData } from '@/lib/menuHelper';
import { getTranslatedTrek } from '@/lib/translationHelpers/trek';
import { getTranslatedCountry } from '@/lib/translationHelpers/country';
import { getTranslatedRegion } from '@/lib/translationHelpers/region';
import { getLanguageFromCookies } from '@/lib/translationHelpers';
import {
  generateMetadata as generateSEOMetadata,
  generateTourSchema,
  generateBreadcrumbSchema,
  getKeywordsForContent,
  generateSEOTitle,
  generateSEODescription,
} from '@/lib/seo';
import StructuredData from '@/app/components/StructuredData';
import TrekPageClient from './TrekPageClient';
import { withStaticParams } from '@/lib/staticParams';
import { serializeForClient } from '@/lib/serialization';
import { toCardFields } from '@/lib/cardFields';

export const revalidate = 3600;
export const dynamicParams = true;

async function safeApiGet(path, query) {
  try {
    return await apiGet(path, query);
  } catch (err) {
    if (err?.status === 404) return null;
    throw err;
  }
}

export async function generateStaticParams() {
  return withStaticParams(async () => {
    const data = await apiGet('/treks', { limit: 100, view: 'card' });
    const treks = withMongoId(listFromResponse(data));
    return treks
      .map((trek) => ({
        country: trek.country || trek.countryRef?.slug || trek.countryId?.slug,
        region: trek.region || trek.regionRef?.slug || trek.regionId?.slug,
        trek: trek.slug,
      }))
      .filter((row) => row.country && row.region && row.trek);
  });
}

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const cookieStore = await cookies();
  const language = getLanguageFromCookies(cookieStore);

  const trekData = await safeApiGet(`/treks/${resolvedParams.trek}`);
  const trek = withMongoId(itemFromResponse(trekData));

  if (!trek) {
    return { title: 'Trek Not Found' };
  }

  const matchesCountry =
    trek.country === resolvedParams.country ||
    trek.countryRef?.slug === resolvedParams.country ||
    trek.countryId?.slug === resolvedParams.country;
  const matchesRegion =
    trek.region === resolvedParams.region ||
    trek.regionRef?.slug === resolvedParams.region ||
    trek.regionId?.slug === resolvedParams.region;
  if (!matchesCountry || !matchesRegion) {
    return { title: 'Trek Not Found' };
  }

  const translatedTrek = getTranslatedTrek(trek, language);
  const countrySlug = trek.country || trek.countryRef?.slug || resolvedParams.country;
  const countryData = await safeApiGet(`/countries/${countrySlug}`);
  const country = withMongoId(itemFromResponse(countryData));
  const translatedCountry = country ? getTranslatedCountry(country, language) : null;
  const countryName = translatedCountry?.name || trek.countryId?.name || resolvedParams.country;

  const baseTitle =
    translatedTrek.meta?.seoTitle ||
    `${translatedTrek.title} - ${translatedTrek.duration} Days ${countryName} Trekking Adventure`;
  const title = generateSEOTitle(baseTitle);
  const description = generateSEODescription(
    translatedTrek.meta?.seoDescription ||
      translatedTrek.description ||
      translatedTrek.shortDescription,
    [translatedTrek.title, countryName, 'trekking', 'nepal']
  );

  const canonicalUrl = `/${resolvedParams.country}/${resolvedParams.region}/${resolvedParams.trek}`;

  let keywords;
  if (
    translatedTrek.meta?.keywords &&
    Array.isArray(translatedTrek.meta.keywords) &&
    translatedTrek.meta.keywords.length > 0
  ) {
    keywords = translatedTrek.meta.keywords;
  } else {
    keywords = getKeywordsForContent('trek', [
      translatedTrek.title,
      countryName,
      trek.regionId?.name || resolvedParams.region,
      `${translatedTrek.title} trek`,
      `${countryName} trekking`,
      `${translatedTrek.duration} days trek`,
      translatedTrek.difficulty?.toLowerCase(),
      'himalaya trekking',
      'nepal trekking',
      'trekking guide',
    ]);
  }

  return generateSEOMetadata({
    title,
    description,
    keywords,
    image: translatedTrek.featuredImage || undefined,
    url: canonicalUrl,
    type: 'article',
    canonical: canonicalUrl,
    publishedTime: trek.createdAt ? new Date(trek.createdAt).toISOString() : undefined,
    modifiedTime: trek.updatedAt ? new Date(trek.updatedAt).toISOString() : undefined,
    section: 'Trekking',
    tags: [countryName, trek.regionId?.name || resolvedParams.region, 'trekking', 'himalaya'],
  });
}

export default async function TrekPage({ params }) {
  const resolvedParams = await params;
  const cookieStore = await cookies();
  const language = getLanguageFromCookies(cookieStore);

  const trekRes = await safeApiGet(`/treks/${resolvedParams.trek}`);
  const trekData = withMongoId(itemFromResponse(trekRes));

  if (!trekData) {
    notFound();
  }

  const matchesCountry =
    trekData.country === resolvedParams.country ||
    trekData.countryRef?.slug === resolvedParams.country ||
    trekData.countryId?.slug === resolvedParams.country;
  const matchesRegion =
    trekData.region === resolvedParams.region ||
    trekData.regionRef?.slug === resolvedParams.region ||
    trekData.regionId?.slug === resolvedParams.region;
  if (!matchesCountry || !matchesRegion) {
    notFound();
  }

  const translatedTrek = getTranslatedTrek(trekData, language);

  const countrySlug =
    trekData.country || trekData.countryRef?.slug || resolvedParams.country;
  const regionSlug = trekData.region || trekData.regionRef?.slug || resolvedParams.region;

  const [countryRes, regionRes, galleryData, relatedRes] = await Promise.all([
    safeApiGet(`/countries/${countrySlug}`),
    safeApiGet(`/regions/${regionSlug}`),
    getGalleryData({
      entityType: 'trek',
      entityId: trekData._id || trekData.id,
    }),
    apiGet('/treks', {
      regionId: trekData.regionId?._id || trekData.regionId?.id || trekData.regionId,
      limit: 20,
      view: 'card',
    }),
  ]);

  const country = withMongoId(itemFromResponse(countryRes));
  const region = withMongoId(itemFromResponse(regionRes));
  const translatedCountry = country ? getTranslatedCountry(country, language) : null;
  const translatedRegion = region ? getTranslatedRegion(region, language) : null;

  const trekGallery = galleryData?.success ? galleryData.data[0] : null;

  const relatedTreksData = withMongoId(listFromResponse(relatedRes))
    .filter((t) => {
      const id = t._id || t.id;
      const selfId = trekData._id || trekData.id;
      if (String(id) === String(selfId)) return false;
      if (t.visible === false) return false;
      return true;
    })
    .slice(0, 4);

  // View-count increment skipped (no public PATCH)

  const serializedTrek = serializeForClient(trekData);
  const serializedCountry = serializeForClient(toCardFields(country));
  const serializedRegion = serializeForClient(toCardFields(region));
  const serializedTrekGallery = trekGallery ? serializeForClient(trekGallery) : null;
  const serializedRelatedTreks = serializeForClient(relatedTreksData.map(toCardFields));

  const countryName = translatedCountry?.name || country?.name || resolvedParams.country;
  const regionName = translatedRegion?.name || region?.name || resolvedParams.region;
  const trekUrl = `/${resolvedParams.country}/${resolvedParams.region}/${resolvedParams.trek}`;
  const breadcrumbs = [
    { name: 'Home', url: '/' },
    { name: countryName, url: `/${resolvedParams.country}` },
    { name: regionName, url: `/${resolvedParams.country}/${resolvedParams.region}` },
    { name: translatedTrek.title, url: trekUrl },
  ];

  const structuredData = [
    generateBreadcrumbSchema(breadcrumbs),
    generateTourSchema({
      name: translatedTrek.title,
      description: translatedTrek.description || translatedTrek.shortDescription,
      image: translatedTrek.featuredImage,
      url: trekUrl,
      duration: translatedTrek.duration,
      difficulty: translatedTrek.difficulty,
      location: `${countryName}, ${regionName}`,
      price: translatedTrek.pricing?.priceFrom || translatedTrek.priceFrom,
      itinerary: translatedTrek.itinerary?.slice(0, 5).map((item) => ({
        name: item.title || `Day ${item.day}`,
        description: item.description,
      })),
      includes: translatedTrek.pricing?.priceIncludes || [],
    }),
  ];

  return (
    <>
      <StructuredData data={structuredData} />
      <TrekPageClient
        trek={serializedTrek}
        country={serializedCountry}
        region={serializedRegion}
        relatedTreks={serializedRelatedTreks}
        trekGallery={serializedTrekGallery}
        resolvedParams={resolvedParams}
      />
    </>
  );
}
