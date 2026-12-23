import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import CompactAppealingNavbar from "@/app/components/CompactAppealingNavbar";
import StructuredData from '@/app/components/StructuredData';
import StylePageContentClient from './StylePageContentClient';
import { getCachedTravelStyle, getCachedTreksByStyle, getCachedToursByStyle, getCachedRelatedStyles } from '@/lib/cache';
import { getTranslatedTravelStyle } from '@/lib/translationHelpers/travelStyle';
import { getLanguageFromCookies } from '@/lib/translationHelpers';
import { 
  generateMetadata as generateSEOMetadata, 
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
  generateFAQSchema,
  getKeywordsForContent,
  generateSEOTitle,
  generateSEODescription
} from '@/lib/seo';
import { serializeForClient } from '@/lib/serialization';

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
    image: translatedStyle.seo?.ogImage?.url || translatedStyle.hero?.image?.url || 'https://res.cloudinary.com/dgsphdhns/image/upload/w_1200,h_630,c_fill,q_auto,f_auto/v1762009430/u6k2kpz73rub2jknqgwn.jpg',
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
    style: serializeForClient(styleData),
    translatedStyle: serializeForClient(translatedStyle),
  };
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
  
  // Get language for related styles
  const cookieStore = await cookies();
  const language = getLanguageFromCookies(cookieStore);
  
  // Pre-fetch secondary data but don't block render
  const secondaryDataPromise = loadSecondaryData(resolvedParams.style, resolvedSearchParams);
  
  // Load related styles (need category from styleData)
  // Increased limit to show all featured styles and more related styles
  const relatedStylesPromise = getCachedRelatedStyles(
    resolvedParams.style, 
    styleData.category || 'Other', 
    12 // Show up to 12 styles (prioritizes featured styles)
  );
  
  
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
  const secondaryData = await secondaryDataPromise;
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
  
  const relatedStyles = await relatedStylesPromise;
  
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
      <CompactAppealingNavbar />
      
      {/* Client Component for Real-time Translation */}
      <StylePageContentClient
        styleData={styleData}
        initialTranslatedStyle={translatedStyle}
        treksData={treksData}
        toursData={toursData}
        relatedStyles={relatedStyles}
        resolvedSearchParams={resolvedSearchParams}
        resolvedParams={resolvedParams}
      />
    </>
  );
}

// Generate static params for all styles - Cached for performance
export async function generateStaticParams() {
  const { cachedQuery, CACHE_CONFIG } = await import('@/lib/cache');
  const connectDB = (await import('@/lib/mongodb')).default;
  const TravelStyle = (await import('@/models/TravelStyle')).default;
  
  try {
    const result = await cachedQuery(
      async () => {
        await connectDB();
        const styles = await TravelStyle.find({
          'settings.visible': { $ne: false },
          'settings.showInMenu': { $ne: false }
        }).select('slug').lean();
        
        return styles.map((style) => ({
          style: style.slug,
        }));
      },
      'travel-styles-static-params',
      {
        revalidate: CACHE_CONFIG.LONG.revalidate,
        tags: [CACHE_CONFIG.TAGS.TRAVEL_STYLES, CACHE_CONFIG.TAGS.STATIC]
      }
    );
    
    return result || [];
  } catch (error) {
    console.error('Error generating static params:', error);
    return [];
  }
}
