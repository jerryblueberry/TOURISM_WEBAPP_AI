import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import StructuredData from '@/app/components/StructuredData';
import StylePageContentClient from './StylePageContentClient';
import Footer from '@/app/components/Footer';
import { withStaticParams } from '@/lib/staticParams';
import { getCachedTravelStyle, getCachedTreksByStyle, getCachedToursByStyle, getCachedRelatedStyles } from '@/lib/cache';
import { getTranslatedTravelStyle } from '@/lib/translationHelpers/travelStyle';
import { getLanguageFromCookies } from '@/lib/translationHelpers';
import {
  DEFAULT_IMAGE,
  generateMetadata as generateSEOMetadata, 
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
  generateFAQSchema,
  getKeywordsForContent,
  generateSEOTitle,
  generateSEODescription
} from '@/lib/seo';
import { serializeForClient } from '@/lib/serialization';
import { getGalleryData } from '@/lib/menuHelper';
import { normalizeTrekMedia } from '@tourism/shared';

// ISR - Optimized for performance with on-demand revalidation
// Cache tags provide instant updates when travel styles are modified
export const revalidate = 3600; // 1 hour - optimized cache time (on-demand revalidation via tags provides instant updates)
export const dynamicParams = true;

// Generate metadata with caching - SEO Optimized
export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  
  // Get language from cookies for metadata
  const cookieStore = await cookies();
  const language = getLanguageFromCookies(cookieStore);
  
  // Use cached style data
  const styleData = await getCachedTravelStyle(resolvedParams.style);
  
  if (!styleData || styleData.settings?.visible === false) {
    return {
      title: 'Style Not Found | Yatra Himalaya',
      description: 'The requested travel style could not be found.'
    };
  }
  
  // Get translated style for metadata
  const translatedStyle = getTranslatedTravelStyle(styleData, language);
  
  const baseTitle = translatedStyle.seo?.metaTitle || translatedStyle.hero?.title || translatedStyle.name || 'Travel Style';
  const title = generateSEOTitle(`${baseTitle} | Yatra Himalaya`, true, 60);
  const baseDescription = translatedStyle.seo?.metaDescription || translatedStyle.description || translatedStyle.longDescription || 'Discover amazing travel experiences';
  const description = generateSEODescription(
    baseDescription,
    [translatedStyle.name, 'travel style', 'trekking', 'nepal', 'himalaya', 'adventure'],
    160
  );
  
  const keywords = getKeywordsForContent('travel-style', [
    translatedStyle.name.toLowerCase(),
    `${translatedStyle.name.toLowerCase()} travel style`,
    `${translatedStyle.name.toLowerCase()} trekking`,
    `${translatedStyle.name.toLowerCase()} tours`,
    `${translatedStyle.category?.toLowerCase() || ''} travel`,
    'nepal trekking',
    'himalaya travel',
    'adventure travel',
    'trekking packages',
    'nepal tours',
    'himalayan adventures',
  ].filter(Boolean));
  
  return generateSEOMetadata({
      title,
      description,
    keywords,
    image: translatedStyle.seo?.ogImage?.url || translatedStyle.hero?.image?.url || DEFAULT_IMAGE,
    url: `/styles/${resolvedParams.style}`,
      type: 'website',
    canonical: `/styles/${resolvedParams.style}`,
    publishedTime: styleData.createdAt ? new Date(styleData.createdAt).toISOString() : undefined,
    modifiedTime: styleData.updatedAt ? new Date(styleData.updatedAt).toISOString() : undefined,
  });
}

// Critical data loader - for above-the-fold content (Hero section)
async function loadCriticalData(styleSlug) {
  // Get language from cookies
  const cookieStore = await cookies();
  const language = getLanguageFromCookies(cookieStore);
  
  // Use cached style data
  const styleData = await getCachedTravelStyle(styleSlug);
  
  if (!styleData || styleData.settings?.visible === false) {
    return null;
  }
  
  // Get translated style
  const translatedStyle = getTranslatedTravelStyle(styleData, language);
  
  return {
    id: styleData.id,
    mediaDisplay: styleData.mediaDisplay,
    style: serializeForClient(slimStyle(styleData)),
    translatedStyle: serializeForClient(slimStyle(translatedStyle)),
  };
}

function slimStyle(style) {
  if (!style) return null;
  return {
    slug: style.slug,
    name: style.name,
    tagline: style.tagline || '',
    description: style.description || style.shortDescription || '',
    shortDescription: style.shortDescription || style.description || '',
    longDescription: style.longDescription || '',
    category: style.category || style.settings?.category || '',
    hero: style.hero || null,
    features: style.features || [],
    faqs: style.faqs || [],
    whyChoose: style.whyChoose || null,
    translations: style.translations || undefined,
  };
}

function heroImageFor(style, treksData, toursData) {
  return style?.hero?.image?.url || treksData?.heroImage || toursData?.heroImage || '';
}

// Secondary data loader - for below-the-fold content (can stream)
async function loadSecondaryData(styleSlug, searchParams) {
  const page = parseInt(searchParams.page) || 1;
  const difficulty = searchParams.difficulty || '';
  const country = searchParams.country || '';
  const contentType = searchParams.type || 'all';
  
  const [treksData, toursData, relatedStyles] = await Promise.all([
    // Load treks if needed
    (contentType === 'all' || contentType === 'treks') 
      ? getCachedTreksByStyle(styleSlug, { difficulty, country, page, limit: 12 })
      : Promise.resolve({ treks: [], filters: {}, pagination: {} }),
    
    // Load tours if needed
    (contentType === 'all' || contentType === 'tours')
      ? getCachedToursByStyle(styleSlug, { difficulty, country, page, limit: 12 })
      : Promise.resolve({ tours: [], filters: {}, pagination: {} }),
    
    // Load related styles (always load)
    Promise.resolve([]), // Will be loaded separately to get category
  ]);
  
  return {
    treksData: serializeForClient(treksData),
    toursData: serializeForClient(toursData),
  };
}

// Main page component - Production Optimized
export default async function StylePage({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  
  // Load critical data first (for hero section)
  const criticalData = await loadCriticalData(resolvedParams.style);
  
  // 404 if not found or hidden
  if (!criticalData) {
    notFound();
  }
  
  const { style: styleData, translatedStyle } = criticalData;
  
  const [secondaryData, relatedStyles, galleryRes] = await Promise.all([
    loadSecondaryData(resolvedParams.style, resolvedSearchParams),
    getCachedRelatedStyles(resolvedParams.style, styleData.category || 'Other', 8),
    getGalleryData({ entityType: 'travelStyle', entityId: criticalData.id }),
  ]);
  const gallery = galleryRes?.success ? galleryRes.data?.[0] : null;
  
  
  // Generate structured data for SEO
  const styleUrl = `/styles/${resolvedParams.style}`;
  const breadcrumbs = [
    { name: 'Home', url: '/' },
    { name: 'Travel Styles', url: '/travel-styles' },
    { name: translatedStyle.name, url: styleUrl },
  ];
  
  const structuredDataSchemas = [
    generateBreadcrumbSchema(breadcrumbs),
    // TravelStyle schema for better SEO
    {
      '@context': 'https://schema.org',
      '@type': 'TravelAction',
      name: translatedStyle.name,
      description: translatedStyle.description || translatedStyle.tagline || '',
      url: `https://www.yatrahimalaya.com${styleUrl}`,
      ...(translatedStyle.hero?.image?.url && {
        image: translatedStyle.hero.image.url,
      }),
      ...(translatedStyle.category && {
        category: translatedStyle.category,
      }),
    },
  ];
      
  // Add FAQ schema if FAQs exist
  if (translatedStyle.faqs && translatedStyle.faqs.length > 0) {
    structuredDataSchemas.push(
      generateFAQSchema(translatedStyle.faqs.filter(faq => faq && faq.question && faq.answer))
    );
  }
  
  // Add collection schema for treks/tours
  const allItems = [
    ...(secondaryData.treksData?.treks || []).map(trek => ({
      type: 'TouristTrip',
      name: trek.title,
      url: `/${trek.country}/${trek.region}/${trek.slug}`,
    })),
    ...(secondaryData.toursData?.tours || []).map(tour => ({
      type: 'TouristTrip',
      name: tour.title,
      url: `/tours/${tour.slug}`,
    })),
  ];
  
  if (allItems.length > 0) {
    structuredDataSchemas.push(
      generateCollectionPageSchema({
        name: `${translatedStyle.name} Travel Experiences`,
        description: `Best ${translatedStyle.name} trekking and tour packages in Nepal and the Himalayas.`,
        url: styleUrl,
        items: allItems.slice(0, 20),
      })
    );
  }
  
  // Extract treks and tours data from cached results
  // NOTE: Don't translate here - pass raw data to client components for real-time translation
  const treksData = secondaryData.treksData || { treks: [], filters: {}, pagination: {} };
  const toursData = secondaryData.toursData || { tours: [], filters: {}, pagination: {} };
    
    // Ensure IDs are strings for client components
    if (treksData.treks && treksData.treks.length > 0) {
      treksData.treks = treksData.treks.map(trek => ({
        ...trek,
        _id: trek._id?.toString() || trek._id,
      }));
    }
    
    if (toursData.tours && toursData.tours.length > 0) {
      toursData.tours = toursData.tours.map(tour => ({
        ...tour,
        _id: tour._id?.toString() || tour._id,
      }));
    }
  
  return (
    <>
      <StructuredData schemas={structuredDataSchemas} />
      
      {/* Client Component for Real-time Translation */}
      <StylePageContentClient
        styleData={styleData}
        initialTranslatedStyle={translatedStyle}
        treksData={treksData}
        toursData={toursData}
        relatedStyles={relatedStyles}
        heroImage={heroImageFor(styleData, treksData, toursData)}
        resolvedSearchParams={resolvedSearchParams}
        photos={gallery?.images?.length ? serializeForClient(gallery.images) : []}
        photoSettings={normalizeTrekMedia('photos', criticalData.mediaDisplay?.photos, gallery?.settings)}
      />
      <Footer />
    </>
  );
}

export async function generateStaticParams() {
  return withStaticParams(async () => {
    const { apiGet, listFromResponse } = await import('@/lib/apiClient');
    const data = await apiGet('/travel-styles', { limit: 100, view: 'card' });
    return listFromResponse(data)
      .filter((style) => style?.slug && style.visible !== false && style.settings?.visible !== false)
      .map((style) => ({ style: style.slug }));
  });
}
