import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import { apiGet, withMongoId, itemFromResponse, listFromResponse } from '@/lib/apiClient';
import { getGalleryData } from '@/lib/menuHelper';
import {
  generateMetadata as generateSEOMetadata,
  generateTourSchema,
  generateBreadcrumbSchema,
  getKeywordsForContent,
  generateSEOTitle,
  generateSEODescription,
} from '@/lib/seo';
import { generateCTROptimizedDescription } from '@/app/components/MetaTags';
import StructuredData from '@/app/components/StructuredData';
import TourPageClient from './TourPageClient';
import { getTranslatedTour } from '@/lib/translationHelpers/tour';
import { getLanguageFromCookies } from '@/lib/translationHelpers';
import { serializeForClient } from '@/lib/serialization';
import { withStaticParams } from '@/lib/staticParams';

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
    const data = await apiGet('/tours', { limit: 100 });
    const tours = withMongoId(listFromResponse(data));
    return tours.map((tour) => ({ slug: tour.slug })).filter((row) => row.slug);
  });
}

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const cookieStore = await cookies();
  const language = getLanguageFromCookies(cookieStore);

  const tourRes = await safeApiGet(`/tours/${resolvedParams.slug}`);
  const tour = withMongoId(itemFromResponse(tourRes));

  if (!tour || tour.visible === false || tour.settings?.visible === false) {
    return {
      title: 'Tour Not Found',
      description: 'The requested tour could not be found.',
    };
  }

  const translatedTour = getTranslatedTour(tour, language);

  const baseTitle =
    translatedTour.seo?.metaTitle ||
    translatedTour.title ||
    `${tour.title} - Premium Tour Package`;
  const title = generateSEOTitle(baseTitle);
  const baseDescription =
    translatedTour.seo?.metaDescription ||
    translatedTour.description ||
    translatedTour.longDescription ||
    tour.description ||
    tour.longDescription ||
    `Experience ${translatedTour.title || tour.title} with Yatra Himalaya`;
  const description = generateCTROptimizedDescription(
    generateSEODescription(baseDescription, [translatedTour.title || tour.title, 'tour', 'nepal']),
    'tour'
  );
  const keywords = getKeywordsForContent('tour', [
    translatedTour.title || tour.title,
    `${translatedTour.title || tour.title} tour`,
    'nepal tour',
    'himalaya tour',
    'custom tour',
  ]);
  const ogImage =
    tour.seo?.ogImage?.url || tour.heroImage?.url || tour.images?.[0]?.url;

  return generateSEOMetadata({
    title,
    description,
    keywords,
    image: ogImage,
    url: `/tours/${resolvedParams.slug}`,
    type: 'article',
    canonical: `/tours/${resolvedParams.slug}`,
    publishedTime: tour.createdAt ? new Date(tour.createdAt).toISOString() : undefined,
    modifiedTime: tour.updatedAt ? new Date(tour.updatedAt).toISOString() : undefined,
  });
}

export default async function TourPage({ params }) {
  const resolvedParams = await params;
  const cookieStore = await cookies();
  const language = getLanguageFromCookies(cookieStore);

  const tourRes = await safeApiGet(`/tours/${resolvedParams.slug}`);
  const tourData = withMongoId(itemFromResponse(tourRes));

  if (!tourData || tourData.visible === false || tourData.settings?.visible === false) {
    notFound();
  }

  const tour = serializeForClient(tourData);
  const translatedTour = getTranslatedTour(tour, language);

  const [galleryData, travelStyles, relatedTours] = await Promise.all([
    (async () => {
      if (tour.galleryId && typeof tour.galleryId === 'object' && tour.galleryId.images) {
        return tour.galleryId;
      }
      const data = await getGalleryData({
        entityType: 'tour',
        entityId: tour._id || tour.id,
      });
      return data?.success && data.data?.length > 0 ? data.data[0] : null;
    })(),
    (async () => {
      if (!tour.travelStyles?.length) return [];
      const stylesRes = await apiGet('/travel-styles', { limit: 100 });
      const wanted = new Set(tour.travelStyles.map((s) => String(s).toLowerCase()));
      return withMongoId(listFromResponse(stylesRes)).filter(
        (s) =>
          wanted.has(String(s.slug).toLowerCase()) &&
          s.visible !== false &&
          s.settings?.visible !== false
      );
    })(),
    (async () => {
      const toursRes = await apiGet('/tours', { limit: 50 });
      const selfId = String(tour._id || tour.id);
      return withMongoId(listFromResponse(toursRes))
        .filter((t) => {
          if (String(t._id || t.id) === selfId) return false;
          if (t.visible === false || t.settings?.visible === false) return false;
          if (tour.type && t.type === tour.type) return true;
          if (
            Array.isArray(tour.travelStyles) &&
            Array.isArray(t.travelStyles) &&
            tour.travelStyles.some((s) => t.travelStyles.includes(s))
          ) {
            return true;
          }
          const tourCountry = tour.countryId?._id || tour.countryId?.id || tour.countryId;
          const otherCountry = t.countryId?._id || t.countryId?.id || t.countryId;
          if (tourCountry && otherCountry && String(tourCountry) === String(otherCountry)) {
            return true;
          }
          return false;
        })
        .slice(0, 4);
    })(),
  ]);

  // View-count increment skipped (no public PATCH)

  const ogImage =
    tour.seo?.ogImage?.url ||
    tour.heroImage?.url ||
    tour.images?.[0]?.url ||
    'https://res.cloudinary.com/dgsphdhns/image/upload/w_1200,h_630,c_fill,q_auto,f_auto/v1762009430/u6k2kpz73rub2jknqgwn.jpg';

  const tourUrl = `/tours/${resolvedParams.slug}`;
  const breadcrumbs = [
    { name: 'Home', url: '/' },
    { name: 'Tours', url: '/tours' },
    { name: translatedTour.title || tour.title, url: tourUrl },
  ];

  const structuredData = [
    generateBreadcrumbSchema(breadcrumbs),
    generateTourSchema({
      name: translatedTour.title || tour.title,
      description:
        translatedTour.description ||
        translatedTour.longDescription ||
        tour.description ||
        tour.longDescription,
      image: ogImage,
      url: tourUrl,
      duration: tour.duration,
      location: tour.destination || 'Nepal',
      price: tour.price?.amount,
    }),
  ];

  return (
    <>
      <StructuredData data={structuredData} />
      <TourPageClient
        tour={serializeForClient(tour)}
        initialTranslatedTour={serializeForClient(translatedTour)}
        travelStyles={serializeForClient(travelStyles)}
        relatedTours={serializeForClient(relatedTours)}
        tourGallery={galleryData ? serializeForClient(galleryData) : null}
        resolvedParams={resolvedParams}
      />
    </>
  );
}
