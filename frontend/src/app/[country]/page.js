import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import { apiGet, withMongoId, itemFromResponse, listFromResponse } from '@/lib/apiClient';
import { getGalleryData } from '@/lib/menuHelper';
import { getTranslatedCountry } from '@/lib/translationHelpers/country';
import { getLanguageFromCookies } from '@/lib/translationHelpers';
import {
  generateMetadata as generateSEOMetadata,
  getKeywordsForContent,
  generateSEOTitle,
  generateSEODescription,
  generatePlaceSchema,
  generateBreadcrumbSchema,
  generateFAQSchema,
} from '@/lib/seo';
import StructuredData from '@/app/components/StructuredData';
import CountryPageClient from './CountryPageClient';
import CountryHeroServer from './CountryHeroServer';
import CompactAppealingNavbar from "@/app/components/CompactAppealingNavbar";
import { withStaticParams } from '@/lib/staticParams';
import { serializeForClient } from '@/lib/serialization';
import { toCardFields } from '@/lib/cardFields';

// Revalidate every hour for fresh content - ISR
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

// Generate static params for SSG with caching
export async function generateStaticParams() {
  return withStaticParams(async () => {
    const data = await apiGet('/countries', { limit: 100 });
    const countries = withMongoId(listFromResponse(data));
    return countries.map((country) => ({ country: country.slug })).filter((row) => row.country);
  });
}

// Generate metadata for SEO
export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const cookieStore = await cookies();
  const language = getLanguageFromCookies(cookieStore);

  const data = await safeApiGet(`/countries/${resolvedParams.country}`);
  const country = withMongoId(itemFromResponse(data));

  if (!country) {
    return { title: 'Country Not Found' };
  }

  const translatedCountry = getTranslatedCountry(country, language);

  const baseTitle = translatedCountry.meta?.seoTitle || `${translatedCountry.name} Trekking Guide - Best Treks, Regions & Adventure Tours`;
  const title = generateSEOTitle(baseTitle, true, 60);
  const baseDescription = translatedCountry.meta?.seoDescription || translatedCountry.description || translatedCountry.shortDescription;
  const description = generateSEODescription(
    baseDescription,
    [translatedCountry.name, 'trekking', 'nepal', 'himalaya', 'adventure', 'travel guide'],
    160
  );
  const keywords = getKeywordsForContent('country', [
    // Keywords entered in the admin SEO tab come first, then the generated defaults.
    ...(Array.isArray(translatedCountry.meta?.keywords) ? translatedCountry.meta.keywords : []),
    translatedCountry.name.toLowerCase(),
    `${translatedCountry.name.toLowerCase()} trekking`,
    `${translatedCountry.name.toLowerCase()} travel guide`,
    `${translatedCountry.name.toLowerCase()} adventure`,
    `${translatedCountry.name.toLowerCase()} tours`,
    `${translatedCountry.name.toLowerCase()} regions`,
    'himalaya trekking',
    'nepal trekking',
    'trekking guide',
    'best trekking',
    'adventure travel',
  ]);

  return generateSEOMetadata({
    title,
    description,
    keywords,
    image: translatedCountry.meta?.ogImage || translatedCountry.image || 'https://res.cloudinary.com/dgsphdhns/image/upload/w_1200,h_630,c_fill,q_auto,f_auto/v1762009430/u6k2kpz73rub2jknqgwn.jpg',
    url: `/${resolvedParams.country}`,
    type: 'website',
    canonical: `/${resolvedParams.country}`,
    publishedTime: country.createdAt ? new Date(country.createdAt).toISOString() : undefined,
    modifiedTime: country.updatedAt ? new Date(country.updatedAt).toISOString() : undefined,
  });
}

async function loadCriticalData(countrySlug) {
  const treksRes = await apiGet('/treks', { limit: 100 });

  const treks = withMongoId(listFromResponse(treksRes)).filter(
    (t) =>
      t.visible !== false &&
      (t.country === countrySlug ||
        t.countryRef?.slug === countrySlug ||
        t.countryId?.slug === countrySlug)
  );

  return { totalTreks: treks.length };
}

async function loadSecondaryData(countryId, countrySlug) {
  const [regionsRes, treksRes, galleryData] = await Promise.all([
    apiGet('/regions', { countryId, limit: 100 }),
    apiGet('/treks', { countryId, limit: 100 }),
    getGalleryData({ entityType: 'country', entityId: countryId }),
  ]);

  let regions = withMongoId(listFromResponse(regionsRes));
  const treks = withMongoId(listFromResponse(treksRes)).filter((t) => t.visible !== false);

  const featuredTreks = treks.filter((t) => t.featured === true).slice(0, 6);
  const popularTreks = treks
    .filter((t) => t.popular === true || t.featured === true)
    .slice(0, 3);

  const trekStatsMap = {};
  for (const trek of treks) {
    const regionId =
      trek.regionId?._id ||
      trek.regionId?.id ||
      trek.regionId ||
      trek.regionRef?.id ||
      null;
    if (!regionId) continue;
    const key = String(regionId);
    if (!trekStatsMap[key]) {
      trekStatsMap[key] = { totalTreks: 0, featuredCount: 0 };
    }
    trekStatsMap[key].totalTreks += 1;
    if (trek.featured) trekStatsMap[key].featuredCount += 1;
  }

  const regionsWithStats = regions.map((region) => {
    const regionId = String(region._id || region.id);
    return {
      ...region,
      stats: {
        ...region.stats,
        totalTreks: trekStatsMap[regionId]?.totalTreks || 0,
        featuredTreks: trekStatsMap[regionId]?.featuredCount || 0,
      },
    };
  });

  const countryGallery = galleryData?.success ? galleryData.data[0] : null;

  return {
    regions: serializeForClient(regionsWithStats.map(toCardFields)),
    featuredTreks: serializeForClient(featuredTreks.map(toCardFields)),
    popularTreks: serializeForClient(popularTreks.map(toCardFields)),
    countryGallery: serializeForClient(countryGallery),
  };
}

export default async function CountryPage({ params }) {
  const resolvedParams = await params;
  const cookieStore = await cookies();
  const language = getLanguageFromCookies(cookieStore);

  // View-count $inc skipped — public pages are unauthenticated; no PATCH required
  const data = await safeApiGet(`/countries/${resolvedParams.country}`);
  const country = withMongoId(itemFromResponse(data));

  if (!country) {
    notFound();
  }

  const initialTranslatedCountry = getTranslatedCountry(country, language);
  const serializedCountry = serializeForClient(country);

  const { totalTreks } = await loadCriticalData(resolvedParams.country);

  const regionsRes = await apiGet('/regions', {
    countryId: country._id || country.id,
    limit: 100,
  });
  const regionCount = listFromResponse(regionsRes).length;

  const secondaryDataPromise = loadSecondaryData(
    country._id || country.id,
    resolvedParams.country
  );

  const countryUrl = `/${resolvedParams.country}`;
  const countryDescription =
    initialTranslatedCountry.meta?.seoDescription ||
    initialTranslatedCountry.description ||
    initialTranslatedCountry.shortDescription ||
    `${initialTranslatedCountry.name} - Complete trekking guide with best treks, regions, and adventure tours.`;

  const breadcrumbs = [
    { name: 'Home', url: '/' },
    { name: initialTranslatedCountry.name, url: countryUrl },
  ];

  const structuredDataSchemas = [
    generateBreadcrumbSchema(breadcrumbs),
    generatePlaceSchema({
      name: initialTranslatedCountry.name,
      description: countryDescription,
      image: initialTranslatedCountry.image,
      url: countryUrl,
      geo: initialTranslatedCountry.coordinates
        ? {
            latitude: initialTranslatedCountry.coordinates.lat,
            longitude: initialTranslatedCountry.coordinates.lng,
          }
        : undefined,
      address: {
        addressLocality: initialTranslatedCountry.capital || initialTranslatedCountry.name,
        addressRegion: initialTranslatedCountry.name,
        addressCountry: country.code || 'NP',
      },
    }),
  ];

  if (initialTranslatedCountry.content?.faqs?.length > 0) {
    structuredDataSchemas.push(
      generateFAQSchema(
        initialTranslatedCountry.content.faqs.filter((faq) => faq && faq.question && faq.answer)
      )
    );
  }

  return (
    <>
      <StructuredData data={structuredDataSchemas} />
      <CompactAppealingNavbar />
      <CountryHeroServer
        translatedCountry={initialTranslatedCountry}
        totalTreks={totalTreks}
        regionCount={regionCount}
        resolvedParams={resolvedParams}
        language={language}
      />
      <CountryPageClient
        country={serializedCountry}
        regions={null}
        featuredTreks={null}
        popularTreks={null}
        countryGallery={null}
        totalTreks={totalTreks}
        resolvedParams={resolvedParams}
        secondaryDataPromise={secondaryDataPromise}
        skipHero={true}
      />
    </>
  );
}
