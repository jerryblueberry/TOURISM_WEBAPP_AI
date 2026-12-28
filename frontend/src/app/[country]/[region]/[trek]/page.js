import { notFound } from 'next/navigation';
import { cookies, headers } from 'next/headers';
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
  generateFAQSchema,
  generateSEOTitle,
  generateSEODescription,
  getKeywordsForContent,
} from '@/lib/seo';
import StructuredData from '@/app/components/StructuredData';
import RefreshOnLanguageChange from '@/app/components/RefreshOnLanguageChange';
import { sectionData, shownSections, withSections } from '@/lib/trekSections';
import TrekHeroServer from './TrekHeroServer';
import TrekPageClient from './TrekPageClient';
import { withStaticParams } from '@/lib/staticParams';
import { serializeForClient } from '@/lib/serialization';
import { mediaPath, photoAlt } from '@/lib/mediaPath';
import { normalizeTrekMedia } from '@tourism/shared';
import { getTrekResources, hasTrekResources } from '@/lib/trekResources';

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

function placeSlug(trek, kind, fallback) {
  const value = trek?.[kind];
  if (typeof value === 'string' && value) return value;
  return value?.slug || trek?.[`${kind}Ref`]?.slug || trek?.[`${kind}Id`]?.slug || fallback;
}

function storedName(trek, kind, fallback) {
  const value = trek?.[kind];
  if (value && typeof value === 'object' && value.name) return value.name;
  return trek?.[`${kind}Name`] || trek?.[`${kind}Id`]?.name || fallback;
}

// English names already come with the trek. French needs the short card lists, which carry the translated names.
async function placeNames(trek, language, countrySlug, regionSlug) {
  const countryName = storedName(trek, 'country', countrySlug);
  const regionName = storedName(trek, 'region', regionSlug);
  if (language === 'en') return { countryName, regionName };

  const [countryRes, regionRes] = await Promise.all([
    safeApiGet('/countries', { slug: countrySlug, limit: 1, view: 'card' }),
    safeApiGet('/regions', { limit: 50, view: 'card' }),
  ]);
  const country = listFromResponse(countryRes).find((item) => item.slug === countrySlug);
  const region = listFromResponse(regionRes).find((item) => item.slug === regionSlug);
  return {
    countryName: getTranslatedCountry(country, language)?.name || countryName,
    regionName: getTranslatedRegion(region, language)?.name || regionName,
  };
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
  if (!trek) return { title: 'Trek Not Found' };

  const matchesCountry = placeSlug(trek, 'country', '') === resolvedParams.country;
  const matchesRegion = placeSlug(trek, 'region', '') === resolvedParams.region;
  if (!matchesCountry || !matchesRegion) return { title: 'Trek Not Found' };

  const translatedTrek = getTranslatedTrek(trek, language);
  const countrySlug = placeSlug(trek, 'country', resolvedParams.country);
  const regionSlug = placeSlug(trek, 'region', resolvedParams.region);
  const { countryName } = await placeNames(trek, language, countrySlug, regionSlug);

  const baseTitle =
    translatedTrek.meta?.seoTitle ||
    `${translatedTrek.title} - ${translatedTrek.duration} Days ${countryName} Trekking Adventure`;
  const title = generateSEOTitle(baseTitle);
  const description = generateSEODescription(
    translatedTrek.meta?.seoDescription || translatedTrek.description || translatedTrek.shortDescription,
    [translatedTrek.title, countryName, 'trekking', 'nepal']
  );
  const canonicalUrl = `/${resolvedParams.country}/${resolvedParams.region}/${resolvedParams.trek}`;
  const keywords =
    Array.isArray(translatedTrek.meta?.keywords) && translatedTrek.meta.keywords.length > 0
      ? translatedTrek.meta.keywords
      : getKeywordsForContent('trek', [
          translatedTrek.title,
          countryName,
          storedName(trek, 'region', resolvedParams.region),
          `${translatedTrek.title} trek`,
          `${countryName} trekking`,
          `${translatedTrek.duration} days trek`,
          translatedTrek.difficulty?.toLowerCase(),
          'himalaya trekking',
          'nepal trekking',
        ]);

  return generateSEOMetadata({
    title,
    description,
    keywords,
    image: translatedTrek.meta?.ogImage || translatedTrek.featuredImage || undefined,
    url: canonicalUrl,
    type: 'article',
    canonical: canonicalUrl,
    publishedTime: trek.createdAt ? new Date(trek.createdAt).toISOString() : undefined,
    modifiedTime: trek.updatedAt ? new Date(trek.updatedAt).toISOString() : undefined,
    section: 'Trekking',
    tags: [countryName, storedName(trek, 'region', resolvedParams.region), 'trekking', 'himalaya'],
  });
}

// What the page opens with. Long sections are left out and fetched while scrolling.
const OPENING_KEYS = [
  'id', '_id', 'slug', 'title', 'overview',
  'difficulty', 'duration', 'maxAltitude', 'altitudeGain', 'groupSize', 'bestMonths',
  'startPoint', 'endPoint', 'routeType', 'totalDistance', 'averageWalkingHours',
  'priceFrom', 'currency',
];

const CRAWLER = /bot|crawl|spider|slurp|externalhit|preview|gpt|claude|perplexity|google-|bingpreview/i;

const pick = (source, keys) =>
  Object.fromEntries(keys.filter((key) => source?.[key] != null).map((key) => [key, source[key]]));

function slimItinerary(days) {
  return (Array.isArray(days) ? days : []).map((day) => ({
    day: day.day,
    title: day.title,
    description: day.description,
    altitude: day.altitude,
    distanceKm: day.distanceKm ?? day.walkingDistance,
    accommodation: typeof day.accommodation === 'object' ? day.accommodation?.name : day.accommodation,
    meals: day.meals,
  }));
}

function galleryImages(gallery, trek) {
  const images = Array.isArray(gallery?.images) ? gallery.images.filter((image) => image?.url) : [];
  const source = images.length
    ? images
    : (Array.isArray(trek.gallery) ? trek.gallery : []).map((item) =>
        typeof item === 'string' ? { url: item, alt: trek.title } : item
      );
  return source
    .filter((item) => item?.url)
    .map((item) => ({ ...item, url: mediaPath(item.url), alt: photoAlt(item.alt, trek.title) }));
}

function routeImages(trek) {
  return (Array.isArray(trek.itineraryImages) ? trek.itineraryImages : [])
    .map((image) => (typeof image === 'string' ? { url: image } : image))
    .filter((image) => image?.url)
    .map((image) => ({ ...image, url: mediaPath(image.url) }));
}

function openingTrek(trek) {
  const opening = pick(trek, OPENING_KEYS);
  opening.overview = trek.overview || trek.shortDescription || trek.description || '';
  if (!trek.content?.highlights?.length && trek.highlights) opening.highlights = trek.highlights;
  return opening;
}

function relatedCard(trek) {
  return {
    _id: trek._id || trek.id,
    slug: trek.slug,
    title: trek.title,
    featuredImage: mediaPath(trek.featuredImage || trek.image),
    difficulty: trek.difficulty,
    duration: trek.duration,
    maxAltitude: trek.maxAltitude,
    shortDescription: trek.shortDescription,
    priceFrom: trek.pricing?.priceFrom || trek.priceFrom,
  };
}

export default async function TrekPage({ params }) {
  const resolvedParams = await params;
  const cookieStore = await cookies();
  const language = getLanguageFromCookies(cookieStore);

  const trekRes = await safeApiGet(`/treks/${resolvedParams.trek}`);
  const trekData = withMongoId(itemFromResponse(trekRes));
  if (!trekData) notFound();

  const matchesCountry = placeSlug(trekData, 'country', '') === resolvedParams.country;
  const matchesRegion = placeSlug(trekData, 'region', '') === resolvedParams.region;
  if (!matchesCountry || !matchesRegion) notFound();

  const translatedTrek = getTranslatedTrek(trekData, language);
  const countrySlug = placeSlug(trekData, 'country', resolvedParams.country);
  const regionSlug = placeSlug(trekData, 'region', resolvedParams.region);

  const [names, galleryData, relatedRes] = await Promise.all([
    placeNames(trekData, language, countrySlug, regionSlug),
    getGalleryData({ entityType: 'trek', entityId: trekData._id || trekData.id }),
    apiGet('/treks', {
      regionId: trekData.regionId?._id || trekData.regionId?.id || trekData.regionId,
      limit: 6,
      view: 'card',
    }),
  ]);

  const trekGallery = galleryData?.success ? galleryData.data[0] : null;
  const images = galleryImages(trekGallery, translatedTrek);
  const maps = routeImages(translatedTrek);

  const relatedTreks = withMongoId(listFromResponse(relatedRes))
    .filter((trek) => {
      const id = trek._id || trek.id;
      if (String(id) === String(trekData._id || trekData.id)) return false;
      return trek.visible !== false;
    })
    .slice(0, 3)
    .map((trek) => relatedCard(getTranslatedTrek(trek, language)));

  const savedMedia = translatedTrek.mediaDisplay || translatedTrek.content?.mediaDisplay || {};
  const mediaDisplay = {
    photos: normalizeTrekMedia('photos', savedMedia.photos, trekGallery?.settings),
    routeMaps: normalizeTrekMedia('routeMaps', savedMedia.routeMaps),
  };
  const mapsInItinerary = mediaDisplay.routeMaps.placement === 'itinerary' && Array.isArray(translatedTrek.itinerary) && translatedTrek.itinerary.length > 0;
  const sections = shownSections(translatedTrek, { galleryCount: images.length, routeImages: mapsInItinerary ? [] : maps });
  const isCrawler = CRAWLER.test((await headers()).get('user-agent') || '');
  const resources = getTrekResources(translatedTrek);
  const opening = {
    ...(hasTrekResources(resources) ? {
      resources,
      ...(resources.videos.some((video) => video.player) && translatedTrek.featuredImage
        ? { resourcePoster: mediaPath(typeof translatedTrek.featuredImage === 'string' ? translatedTrek.featuredImage : translatedTrek.featuredImage.url) }
        : {}),
    } : {}),
    ...openingTrek(translatedTrek),
    mediaDisplay,
    ...(mapsInItinerary ? { itineraryRouteImages: maps } : {}),
    itinerary: slimItinerary(translatedTrek.itinerary),
    pricing: pick(translatedTrek.pricing || {}, [
      'priceFrom', 'currency', 'priceIncludes', 'priceExcludes', 'priceNotes', 'cancellationPolicy',
    ]),
    content: pick(translatedTrek.content || {}, ['highlights', 'challenges', 'rewards']),
  };

  const fullForCrawler = isCrawler
    ? withSections(
        opening,
        sections.map((id) =>
          sectionData(translatedTrek, id, {
            gallery: images.length
              ? {
                  images: images.map((image) => ({
                    url: image.url,
                    alt: image.alt || '',
                    caption: image.caption || '',
                    ...(image.width && image.height ? { width: image.width, height: image.height } : {}),
                  })),
                  layout: trekGallery?.settings?.layout || 'grid',
                  showCaptions: trekGallery?.settings?.showCaptions !== false,
                  showThumbnails: trekGallery?.settings?.showThumbnails !== false,
                }
              : null,
            routeImages: maps,
          })
        )
      )
    : opening;

  const { countryName, regionName } = names;
  const trekUrl = `/${resolvedParams.country}/${resolvedParams.region}/${resolvedParams.trek}`;
  const whatsapp =
    translatedTrek.meta?.whatsapp ||
    translatedTrek.content?.whatsapp ||
    process.env.NEXT_PUBLIC_WHATSAPP ||
    '9779851134724';

  const faqs = (translatedTrek.content?.faq || []).filter((faq) => faq?.question && faq?.answer);
  const structuredData = [
    generateBreadcrumbSchema([
      { name: 'Home', url: '/' },
      { name: countryName, url: `/${resolvedParams.country}` },
      { name: regionName, url: `/${resolvedParams.country}/${resolvedParams.region}` },
      { name: translatedTrek.title, url: trekUrl },
    ]),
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
  if (faqs.length) structuredData.push(generateFAQSchema(faqs));

  return (
    <>
      <StructuredData data={structuredData} />
      <RefreshOnLanguageChange language={language} />
      <TrekHeroServer
        trek={translatedTrek}
        countryName={countryName}
        regionName={regionName}
        resolvedParams={resolvedParams}
        language={language}
        whatsapp={whatsapp}
      />
      <TrekPageClient
        key={language}
        trek={serializeForClient(fullForCrawler)}
        sections={sections}
        laterSections={isCrawler ? [] : sections}
        relatedTreks={serializeForClient(relatedTreks)}
        resolvedParams={resolvedParams}
        whatsapp={whatsapp}
        regionName={regionName}
      />
    </>
  );
}
