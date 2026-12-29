import { notFound } from 'next/navigation';
import { cookies, headers } from 'next/headers';
import { apiGet, withMongoId, itemFromResponse, listFromResponse } from '@/lib/apiClient';
import { getGalleryData } from '@/lib/menuHelper';
import { getTranslatedCountry } from '@/lib/translationHelpers/country';
import { getTranslatedRegion } from '@/lib/translationHelpers/region';
import { getTranslatedTrek } from '@/lib/translationHelpers/trek';
import { getLanguageFromCookies } from '@/lib/translationHelpers';
import {
  DEFAULT_IMAGE,
  generateMetadata as generateSEOMetadata,
  getKeywordsForContent,
  generateSEOTitle,
  generateSEODescription,
  generatePlaceSchema,
  generateBreadcrumbSchema,
  generateFAQSchema,
} from '@/lib/seo';
import StructuredData from '@/app/components/StructuredData';
import { sectionData, shownSections, withSections } from '@/lib/countrySections';
import CountryPageClient from './CountryPageClient';
import RefreshOnLanguageChange from '@/app/components/RefreshOnLanguageChange';
import CountryHeroServer from './CountryHeroServer';
import { withStaticParams } from '@/lib/staticParams';
import { serializeForClient } from '@/lib/serialization';
import { toCardFields } from '@/lib/cardFields';
import { normalizeTrekMedia } from '@tourism/shared';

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
    const data = await apiGet('/countries', { limit: 100, view: 'card' });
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
    image: translatedCountry.meta?.ogImage || translatedCountry.image || DEFAULT_IMAGE,
    url: `/${resolvedParams.country}`,
    type: 'website',
    canonical: `/${resolvedParams.country}`,
    publishedTime: country.createdAt ? new Date(country.createdAt).toISOString() : undefined,
    modifiedTime: country.updatedAt ? new Date(country.updatedAt).toISOString() : undefined,
  });
}

// What the page opens with, in the visitor's language. Everything passed to the browser is also written into the
// HTML, so the long sections (countrySections.js) are left out and fetched while scrolling.
const COUNTRY_KEYS = [
  'slug', 'name', 'description', 'shortDescription', 'capital', 'population', 'area', 'topography', 'currency',
  'language', 'timezone', 'callingCode', 'bestMonths', 'externalLinks', 'testimonials',
];
const CONTENT_KEYS = ['overview', 'highlights', 'history', 'geography', 'wildlife', 'adventure', 'travelTips', 'testimonials'];

// Search engines and AI assistants don't scroll, so they get the same page with every section already in it
const CRAWLER = /bot|crawl|spider|slurp|externalhit|preview|gpt|claude|perplexity|google-|bingpreview/i;

const pick = (source, keys) => Object.fromEntries(keys.filter((key) => source?.[key] != null).map((key) => [key, source[key]]));

const cardIn = (translate, language) => (item) => {
  const { translations, ...card } = toCardFields(translate(item, language));
  return card;
};

function buildSecondaryData(regions, treks, galleryData, language) {
  const featuredTreks = treks.filter((t) => t.featured === true).slice(0, 6);
  const popularTreks = treks
    .filter((t) => t.popular === true || t.featured === true)
    .slice(0, 3);

  const countryGallery = galleryData?.success ? galleryData.data[0] : null;

  return {
    regions: serializeForClient(regions.map(cardIn(getTranslatedRegion, language))),
    featuredTreks: serializeForClient(featuredTreks.map(cardIn(getTranslatedTrek, language))),
    popularTreks: serializeForClient(popularTreks.map(cardIn(getTranslatedTrek, language))),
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
  const sections = shownSections(initialTranslatedCountry);
  const isCrawler = CRAWLER.test((await headers()).get('user-agent') || '');
  const opening = {
    ...pick(initialTranslatedCountry, COUNTRY_KEYS),
    content: pick(initialTranslatedCountry.content, CONTENT_KEYS),
    trekking: pick(initialTranslatedCountry.trekking, ['difficulty']),
    safetyLevel: country.safety?.level, // the untranslated value picks the label
  };
  const serializedCountry = serializeForClient(
    isCrawler ? withSections(opening, sections.map((id) => sectionData(initialTranslatedCountry, id))) : opening
  );

  // All at once: waiting for one before asking for the next made the page slow to start
  const countryId = country._id || country.id;
  const [regionsRes, treksRes, galleryData] = await Promise.all([
    apiGet('/regions', { countryId, limit: 100, view: 'card' }),
    apiGet('/treks', { countryId, limit: 100, view: 'card' }),
    getGalleryData({ entityType: 'country', entityId: countryId }),
  ]);
  const allRegions = withMongoId(listFromResponse(regionsRes));
  const treks = withMongoId(listFromResponse(treksRes)).filter((t) => t.visible !== false);
  const totalTreks = treksRes?.total ?? treks.length;
  const regionCount = regionsRes?.total ?? allRegions.length;
  const secondary = buildSecondaryData(allRegions, treks, galleryData, language);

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
      <RefreshOnLanguageChange language={language} />
      <CountryHeroServer
        translatedCountry={initialTranslatedCountry}
        totalTreks={totalTreks}
        regionCount={regionCount}
        resolvedParams={resolvedParams}
        language={language}
      />
      <CountryPageClient
        key={language}
        country={serializedCountry}
        sections={sections}
        laterSections={isCrawler ? [] : sections}
        {...secondary}
        photoSettings={normalizeTrekMedia('photos', country.mediaDisplay?.photos, secondary.countryGallery?.settings)}
        totalTreks={totalTreks}
        resolvedParams={resolvedParams}
        skipHero={true}
      />
    </>
  );
}
