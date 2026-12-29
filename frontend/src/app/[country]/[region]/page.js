import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import { apiGet, withMongoId, itemFromResponse, listFromResponse } from '@/lib/apiClient';
import { getCachedRegionTreks, getCachedRegionTours, getCachedRegionGallery } from '@/lib/cache';
import { getTranslatedCountry } from '@/lib/translationHelpers/country';
import { getTranslatedRegion } from '@/lib/translationHelpers/region';
import { getTranslatedTrek } from '@/lib/translationHelpers/trek';
import { getTranslatedTour } from '@/lib/translationHelpers/tour';
import { getLanguageFromCookies } from '@/lib/translationHelpers';
import {
  generateMetadata as generateSEOMetadata,
  generateSEOTitle,
  generateSEODescription,
  getKeywordsForContent,
  generateBreadcrumbSchema,
  generatePlaceSchema,
} from '@/lib/seo';
import { generateCTROptimizedDescription } from '@/app/components/MetaTags';
import StructuredData from '@/app/components/StructuredData';
import RegionPageClient from './RegionPageClient';
import RegionHeroServer from './RegionHeroServer';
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
    const data = await apiGet('/regions', { limit: 100, view: 'card' });
    const regions = withMongoId(listFromResponse(data));
    return regions
      .map((region) => ({
        country: region.countrySlug || region.country || region.countryRef?.slug || region.countryId?.slug,
        region: region.slug,
      }))
      .filter((row) => row.country && row.region);
  });
}

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const cookieStore = await cookies();
  const language = getLanguageFromCookies(cookieStore);

  const regionData = await safeApiGet(`/regions/${resolvedParams.region}`);
  const region = withMongoId(itemFromResponse(regionData));

  if (!region) {
    return { title: 'Region Not Found' };
  }

  const matchesCountry =
    region.country === resolvedParams.country ||
    region.countrySlug === resolvedParams.country ||
    region.countryRef?.slug === resolvedParams.country ||
    region.countryId?.slug === resolvedParams.country;
  if (!matchesCountry) {
    return { title: 'Region Not Found' };
  }

  const translatedRegion = getTranslatedRegion(region, language);
  const countryData = await safeApiGet(
    `/countries/${region.countrySlug || region.country || resolvedParams.country}`
  );
  const country = withMongoId(itemFromResponse(countryData));
  const translatedCountry = country ? getTranslatedCountry(country, language) : null;
  const countryName = translatedCountry?.name || region.countryId?.name || resolvedParams.country;

  const baseTitle =
    translatedRegion.meta?.seoTitle ||
    `${translatedRegion.name} Trekking Guide - Best Treks & Adventures in ${countryName}`;
  const title = generateSEOTitle(baseTitle);
  const baseDescription =
    translatedRegion.meta?.seoDescription ||
    translatedRegion.description ||
    translatedRegion.shortDescription;
  const description = generateCTROptimizedDescription(
    generateSEODescription(baseDescription, [translatedRegion.name, countryName, 'trekking']),
    'region'
  );
  const keywords = getKeywordsForContent('region', [
    translatedRegion.name,
    `${translatedRegion.name} trekking`,
    `${countryName} trekking`,
    `${translatedRegion.name} adventures`,
    'himalaya trekking',
    'nepal trekking',
  ]);

  return generateSEOMetadata({
    title,
    description,
    keywords,
    image: translatedRegion.image,
    url: `/${resolvedParams.country}/${resolvedParams.region}`,
    type: 'website',
    canonical: `/${resolvedParams.country}/${resolvedParams.region}`,
  });
}

async function loadSecondaryData(countrySlug, regionSlug, regionId, language) {
  const [treks, tours, regionGallery] = await Promise.all([
    getCachedRegionTreks(countrySlug, regionSlug),
    getCachedRegionTours(regionId),
    getCachedRegionGallery(regionId),
  ]);

  const translatedTreks = treks.map((trek) => getTranslatedTrek(trek, language) || trek);

  return {
    treks: serializeForClient(translatedTreks.map(toCardFields)),
    tours: serializeForClient(tours.map((tour) => toCardFields(getTranslatedTour(tour, language)))),
    regionGallery: regionGallery ? serializeForClient(regionGallery) : null,
  };
}

export default async function RegionPage({ params }) {
  const resolvedParams = await params;
  const cookieStore = await cookies();
  const language = getLanguageFromCookies(cookieStore);

  // View-count $inc skipped — public unauthenticated pages
  const regionData = await safeApiGet(`/regions/${resolvedParams.region}`);
  const region = withMongoId(itemFromResponse(regionData));

  if (!region) {
    notFound();
  }

  const matchesCountry =
    region.country === resolvedParams.country ||
    region.countrySlug === resolvedParams.country ||
    region.countryRef?.slug === resolvedParams.country ||
    region.countryId?.slug === resolvedParams.country;
  if (!matchesCountry) {
    notFound();
  }

  const translatedRegion = getTranslatedRegion(region, language);

  const countryData = await safeApiGet(
    `/countries/${region.countrySlug || region.country || resolvedParams.country}`
  );
  const country = withMongoId(itemFromResponse(countryData));
  const translatedCountry = country ? getTranslatedCountry(country, language) : null;

  const secondaryDataPromise = loadSecondaryData(
    resolvedParams.country,
    resolvedParams.region,
    region._id || region.id,
    language
  );

  const trekCount = Number(region.trekCount ?? region.stats?.totalTreks ?? 0) || 0;
  const serializedRegion = serializeForClient(region);
  const serializedCountry = serializeForClient(toCardFields(country));

  const countryName = translatedCountry?.name || country?.name || resolvedParams.country;
  const regionName = translatedRegion?.name || region?.name || resolvedParams.region;
  const regionUrl = `/${resolvedParams.country}/${resolvedParams.region}`;
  const breadcrumbs = [
    { name: 'Home', url: '/' },
    { name: countryName, url: `/${resolvedParams.country}` },
    { name: regionName, url: regionUrl },
  ];

  const structuredData = [
    generateBreadcrumbSchema(breadcrumbs),
    generatePlaceSchema({
      name: regionName,
      description: translatedRegion.description || translatedRegion.shortDescription,
      image: translatedRegion.image,
      url: regionUrl,
      geo:
        region.coordinates?.lat !== undefined && region.coordinates?.lng !== undefined
          ? { latitude: region.coordinates.lat, longitude: region.coordinates.lng }
          : undefined,
      address: {
        addressLocality: regionName,
        addressRegion: countryName,
        addressCountry: country?.code || 'NP',
      },
    }),
  ];

  return (
    <>
      <StructuredData data={structuredData} />
      <RegionHeroServer
        translatedRegion={translatedRegion}
        translatedCountry={translatedCountry}
        trekCount={trekCount}
        resolvedParams={resolvedParams}
        language={language}
      />
      <RegionPageClient
        region={serializedRegion}
        country={serializedCountry}
        resolvedParams={resolvedParams}
        secondaryDataPromise={secondaryDataPromise}
      />
    </>
  );
}
