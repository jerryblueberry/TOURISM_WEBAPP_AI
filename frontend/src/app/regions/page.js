import { Suspense } from 'react';
import { cookies } from 'next/headers';
import dynamic from 'next/dynamic';
import connectDB from '@/lib/mongodb';
import Country from '@/models/Country';
import Region from '@/models/Region';
import Trek from '@/models/Trek';
import CompactAppealingNavbar from "@/app/components/CompactAppealingNavbar";
import { getTranslatedCountry } from '@/lib/translationHelpers/country';
import { getTranslatedRegion } from '@/lib/translationHelpers/region';
import { getLanguageFromCookies } from '@/lib/translationHelpers';
import RegionsPageClient from '@/app/components/Regions/RegionsPageClient';
import { serializeForClient } from '@/lib/serialization';
import { toCardFields, toOption } from '@/lib/cardFields';
import { cachedQuery, CACHE_CONFIG as CACHE } from '@/lib/cache';

// ISR: Revalidate every hour for fresh content
export const revalidate = 3600;

// Allow dynamic params for better performance
export const dynamicParams = true;

// Lazy load non-critical components for better performance
const Footer = dynamic(() => import("@/app/components/Footer"), {
  ssr: true,
  loading: () => null,
});

const RegionFooterCTA = dynamic(() => import('@/app/components/Regions/RegionFooterCTA'), {
  ssr: true,
  loading: () => null,
});

// Generate dynamic metadata for SEO with caching
export async function generateMetadata({ searchParams }) {
  const resolvedSearchParams = await searchParams;
  
  try {
    await connectDB();
  
    // Use cached counts for better performance
    const [totalRegions, totalTreks] = await Promise.all([
      cachedQuery(
        async () => await Region.countDocuments({ visible: true }),
        'regions-count',
        { revalidate: CACHE.MEDIUM.revalidate, tags: ['regions'] }
      ),
      cachedQuery(
        async () => await Trek.countDocuments({ visible: true, status: 'active' }),
        'treks-count',
        { revalidate: CACHE.MEDIUM.revalidate, tags: ['treks'] }
      )
    ]);
    
    // The site name is added by the root layout's title template, so it is not repeated here.
    const baseTitle = 'All Regions: Explore Trekking Destinations';
    const baseDescription = `Discover ${totalRegions} trekking regions across the Himalayas with ${totalTreks}+ treks. Find the right destination for your next adventure.`;
    
    const filterText = [];
    if (resolvedSearchParams.country) filterText.push(resolvedSearchParams.country);
    if (resolvedSearchParams.featured === 'true') filterText.push('featured');
    if (resolvedSearchParams.accessibility) filterText.push(resolvedSearchParams.accessibility);
    
    const title = filterText.length > 0 
      ? `${filterText.join(', ').toUpperCase()} Regions - Trekking Destinations`
      : baseTitle;
    
    const description = filterText.length > 0
      ? `Explore ${filterText.join(', ')} trekking regions. ${baseDescription}`
      : baseDescription;

    return {
    title,
    description,
    keywords: [
      'trekking regions',
      'Himalayan regions',
      'Nepal trekking',
      'Bhutan trekking',
      'Tibet trekking',
      'adventure destinations',
      'mountain regions',
      'trekking areas',
      ...(filterText.length > 0 ? filterText : [])
    ],
    openGraph: {
      title,
      description,
      type: 'website',
      siteName: 'Yatra Himalaya',
      images: [
        {
          url: '/og-regions.jpg',
          width: 1200,
          height: 630,
          alt: 'Himalayan Trekking Regions',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
    alternates: {
      canonical: '/regions',
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
  } catch (error) {
    // Fallback metadata if database connection fails
    return {
      title: 'All Regions: Explore Trekking Destinations',
      description: 'Discover incredible trekking regions across the Himalayas. Find the perfect destination for your next adventure.',
      keywords: ['trekking regions', 'Himalayan regions', 'Nepal trekking', 'Bhutan trekking', 'Tibet trekking'],
    };
  }
}

/**
 * Apply filters to regions array efficiently
 * @param {Array} regions - Array of regions to filter
 * @param {Object} filters - Filter criteria
 * @returns {Array} Filtered regions
 */
function applyRegionFilters(regions, filters) {
  let filtered = regions;
  
  if (filters.country) {
    filtered = filtered.filter(region => 
      region.country === filters.country || 
      region.countryId?.slug === filters.country
    );
  }
  
  if (filters.featured === 'true') {
    filtered = filtered.filter(region => region.featured === true);
  }
  
  if (filters.accessibility) {
    filtered = filtered.filter(region => 
      region.accessibility === filters.accessibility
    );
  }
  
  return filtered;
}

/**
 * Sort regions based on sort parameter
 * @param {Array} regions - Array of regions to sort
 * @param {string} sortBy - Sort criteria
 * @returns {Array} Sorted regions
 */
function sortRegions(regions, sortBy = 'name') {
  const sorted = [...regions]; // Create copy to avoid mutating original
  
  switch (sortBy) {
    case 'treks':
      sorted.sort((a, b) => (b.trekStats?.count || 0) - (a.trekStats?.count || 0));
      break;
    case 'altitude':
      sorted.sort((a, b) => (b.altitude?.max || 0) - (a.altitude?.max || 0));
      break;
    case 'popularity':
      sorted.sort((a, b) => (b.stats?.popularityScore || 0) - (a.stats?.popularityScore || 0));
      break;
    default:
      sorted.sort((a, b) => a.name.localeCompare(b.name));
  }
  
  return sorted;
}

export default async function RegionsPage({ searchParams }) {
  try {
    const resolvedSearchParams = await searchParams;
    await connectDB();

    // Get language from cookies
    const cookieStore = await cookies();
    const language = getLanguageFromCookies(cookieStore);

    // OPTIMIZED: Fetch all data in parallel with caching (no filters for better cache hit rate)
    const [allCountries, allRegions, allTrekCounts, featuredTreks] = await Promise.all([
      // Cache countries query
      cachedQuery(
        async () => {
          return await Country.find({ visible: true })
            .select('_id name slug flag order')
            .sort({ order: 1, name: 1 })
            .lean();
        },
        'all-countries',
        { revalidate: CACHE.MEDIUM.revalidate, tags: ['countries'] }
      ),
      
      // Cache ALL regions query (better cache hit rate than filtered queries)
      cachedQuery(
        async () => {
          return await Region.find({ visible: true })
            .select('_id name slug image description shortDescription country countryId featured accessibility altitude stats content translations order')
            .populate('countryId', 'name slug flag')
            .sort({ order: 1, name: 1 })
            .lean();
        },
        'all-regions',
        { revalidate: CACHE.MEDIUM.revalidate, tags: ['regions'] }
      ),
      
      // Cache ALL trek counts (better cache hit rate)
      cachedQuery(
        async () => {
          return await Trek.aggregate([
            {
              $match: {
                visible: true,
                status: 'active'
              }
            },
            {
              $group: {
                _id: '$regionId',
                count: { $sum: 1 },
                featuredCount: {
                  $sum: { $cond: [{ $eq: ['$featured', true] }, 1, 0] }
                },
                avgDuration: { $avg: '$duration' },
                avgPrice: { $avg: '$pricing.priceFrom' }
              }
            }
          ]);
        },
        'all-trek-counts',
        { revalidate: CACHE.MEDIUM.revalidate, tags: ['treks', 'regions'] }
      ),
      
      // Fetch featured treks with caching (included in parallel fetch)
      cachedQuery(
        async () => {
          return await Trek.find({
            visible: true,
            status: 'active',
            featured: true
          })
            .select('title slug featuredImage pricing.priceFrom duration difficulty country region description highlights featured translations')
            .sort({ order: 1, popularityScore: -1 })
            .limit(6)
            .lean();
        },
        'featured-treks-regions-page',
        { revalidate: CACHE.MEDIUM.revalidate, tags: ['treks'] }
      )
    ]);

    // Create trek counts map for quick lookup
    const trekStatsMap = new Map();
    allTrekCounts.forEach(stat => {
      if (stat._id) {
        trekStatsMap.set(stat._id.toString(), stat);
      }
    });

    // Apply filters in memory (fast since data is cached)
    const filteredRegions = applyRegionFilters(allRegions, resolvedSearchParams);

    // Translate regions and enhance with stats
    const regionsWithStats = filteredRegions.map(region => {
      const translatedRegion = getTranslatedRegion(region, language);
      const regionId = region._id.toString();
      
      return {
        ...translatedRegion,
        _id: regionId,
        countryId: region.countryId?._id?.toString() || region.countryId?.toString(),
        trekStats: trekStatsMap.get(regionId) || {
          count: 0,
          featuredCount: 0,
          avgDuration: 0,
          avgPrice: 0
        }
      };
    });

    // Translate countries
    const translatedCountries = allCountries.map(country => ({
      ...getTranslatedCountry(country, language),
      _id: country._id.toString()
    }));

    // Sort regions
    const sortBy = resolvedSearchParams.sort || 'name';
    const sortedRegions = sortRegions(regionsWithStats, sortBy);

    // Pagination
    const limit = 6; // Per page limit
    const page = Math.max(1, parseInt(resolvedSearchParams.page) || 1);
    const skip = (page - 1) * limit;
    const total = sortedRegions.length;
    const totalPages = Math.ceil(total / limit);
    const paginatedRegions = sortedRegions.slice(skip, skip + limit);

    // Serialize data for client
    const serializedRegions = serializeForClient(paginatedRegions.map(toCardFields));
    const serializedCountries = serializeForClient(translatedCountries.map(toOption));
    const serializedFeaturedTreks = serializeForClient(featuredTreks.map(toCardFields));

    // Generate structured data for SEO (optimized - only generate for first page)
    const structuredData = page === 1 ? {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Trekking Regions',
      description: `Explore ${allRegions.length} incredible trekking regions across the Himalayas`,
      url: 'https://www.yatrahimalaya.com/regions',
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: allRegions.length,
        itemListElement: paginatedRegions.slice(0, 10).map((region, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'Place',
            name: region.name,
            description: region.description || region.shortDescription || '',
            url: `https://www.yatrahimalaya.com/${region.country}/${region.slug}`
          }
        }))
      }
    } : null;

    return (
      <>
        {structuredData && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
          />
        )}
        <CompactAppealingNavbar />
        {/* The wrapper stops the sticky filter bar at the end of the list */}
        <div>
          <RegionsPageClient 
            regions={serializedRegions}
            countries={serializedCountries}
            allRegionsCount={allRegions.length}
            filteredCount={sortedRegions.length}
            searchParams={resolvedSearchParams}
            featuredTreks={serializedFeaturedTreks}
            pagination={{
              page,
              limit,
              total,
              totalPages,
              hasNextPage: page < totalPages,
              hasPrevPage: page > 1
            }}
          />
        </div>
        <Suspense fallback={null}>
          <RegionFooterCTA />
        </Suspense>
        <Suspense fallback={null}>
          <Footer />
        </Suspense>
      </>
    );
  } catch (error) {
    console.error('Error rendering regions page:', error);
    // Return error state - Next.js will handle error boundary
    throw error;
  }
}


