import { cookies } from 'next/headers';
import connectDB from '@/lib/mongodb';
import Country from '@/models/Country';
import Region from '@/models/Region';
import Trek from '@/models/Trek';
import CompactAppealingNavbar from "@/app/components/CompactAppealingNavbar";
import Footer from "@/app/components/Footer";
import { getTranslatedCountry } from '@/lib/translationHelpers/country';
import { getTranslatedRegion } from '@/lib/translationHelpers/region';
import { getTranslatedTrek } from '@/lib/translationHelpers/trek';
import { getLanguageFromCookies } from '@/lib/translationHelpers';
import { toCardFields, toOption } from '@/lib/cardFields';
import TreksPageClient from '@/app/components/Treks/TreksPageClient';
import TreksFooterCTA from '@/app/components/Treks/TreksFooterCTA';

// Generate dynamic metadata for SEO
export async function generateMetadata({ searchParams }) {
  const resolvedSearchParams = await searchParams;
  
  try {
    await connectDB();
    
    const totalTreks = await Trek.countDocuments({ visible: true, status: 'active' });
    const totalRegions = await Region.countDocuments({ visible: true });
    
    // The site name is added by the root layout's title template, so it is not repeated here.
    const baseTitle = 'All Treks: Explore Trekking Adventures';
    const baseDescription = `Discover ${totalTreks} trekking adventures across ${totalRegions} regions of the Himalayas. Compare routes, difficulty and seasons, then plan your trek.`;
    
    const filterText = [];
    if (resolvedSearchParams.country) filterText.push(resolvedSearchParams.country);
    if (resolvedSearchParams.region) filterText.push(resolvedSearchParams.region);
    if (resolvedSearchParams.difficulty) filterText.push(resolvedSearchParams.difficulty);
    if (resolvedSearchParams.featured === 'true') filterText.push('featured');
    
    const title = filterText.length > 0 
      ? `${filterText.join(', ').toUpperCase()} Treks - Trekking Adventures`
      : baseTitle;
    
    const description = filterText.length > 0
      ? `Explore ${filterText.join(', ')} trekking adventures. ${baseDescription}`
      : baseDescription;

    return {
      title,
      description,
      keywords: [
        'trekking',
        'Himalayan treks',
        'Nepal treks',
        'Bhutan treks',
        'Tibet treks',
        'adventure treks',
        'mountain treks',
        'trekking routes',
        ...(filterText.length > 0 ? filterText : [])
      ],
      openGraph: {
        title,
        description,
        type: 'website',
        siteName: 'Yatra Himalaya',
        images: [
          {
            url: '/og-treks.jpg',
            width: 1200,
            height: 630,
            alt: 'Himalayan Trekking Adventures',
          },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
      },
      alternates: {
        canonical: '/treks',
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
      title: 'All Treks: Explore Trekking Adventures',
      description: 'Discover incredible trekking adventures across the Himalayas. Find the perfect trek for your next adventure.',
      keywords: ['trekking', 'Himalayan treks', 'Nepal treks', 'Bhutan treks', 'Tibet treks'],
    };
  }
}

/**
 * Serialize MongoDB objects to plain JavaScript objects
 */
function serializeForClient(obj) {
  if (obj === null || obj === undefined) {
    return obj;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => serializeForClient(item));
  }
  
  if (typeof obj === 'object') {
    if (
      (obj.constructor && obj.constructor.name === 'ObjectId') ||
      (obj._bsontype === 'ObjectId') ||
      (typeof obj.toHexString === 'function')
    ) {
      return obj.toString();
    }
    
    if (obj instanceof Date) {
      return obj.toISOString();
    }
    
    if (obj instanceof Map) {
      const plainObj = {};
      for (const [key, value] of obj.entries()) {
        plainObj[key] = serializeForClient(value);
      }
      return plainObj;
    }
    
    if (Buffer.isBuffer(obj)) {
      return obj.toString();
    }
    
    const serialized = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key) && key !== 'toJSON') {
        serialized[key] = serializeForClient(obj[key]);
      }
    }
    return serialized;
  }
  
  return obj;
}

export default async function TreksPage({ searchParams }) {
  const resolvedSearchParams = await searchParams;
  await connectDB();

  // Get language from cookies
  const cookieStore = await cookies();
  const language = getLanguageFromCookies(cookieStore);

  // OPTIMIZED: Fetch all data in parallel for better performance
  const [countries, allRegions, allTreks] = await Promise.all([
    Country.find({ visible: true })
      .sort({ order: 1, name: 1 })
      .lean(),
    Region.find({ visible: true })
      .populate('countryId', 'name slug flag')
      .sort({ order: 1, name: 1 })
      .lean(),
    Trek.find({ 
      visible: true,
      status: 'active'
    })
      .populate('countryId', 'name slug flag')
      .populate('regionId', 'name slug')
      .sort({ featured: -1, order: 1, name: 1 })
      .lean()
  ]);

  // Translate treks
  const translatedTreks = allTreks.map(trek => ({
    ...getTranslatedTrek(trek, language),
    _id: trek._id.toString(),
    countryId: trek.countryId?._id?.toString() || trek.countryId?.toString(),
    regionId: trek.regionId?._id?.toString() || trek.regionId?.toString(),
  }));

  // Translate countries
  const translatedCountries = countries.map(country => ({
    ...getTranslatedCountry(country, language),
    _id: country._id.toString()
  }));

  // Translate regions
  const translatedRegions = allRegions.map(region => ({
    ...getTranslatedRegion(region, language),
    _id: region._id.toString(),
    countryId: region.countryId?._id?.toString() || region.countryId?.toString(),
  }));

  // Apply filters
  let filteredTreks = translatedTreks;
  
  if (resolvedSearchParams.country) {
    filteredTreks = filteredTreks.filter(trek => 
      trek.country === resolvedSearchParams.country
    );
  }
  
  if (resolvedSearchParams.region) {
    filteredTreks = filteredTreks.filter(trek => 
      trek.region === resolvedSearchParams.region
    );
  }
  
  if (resolvedSearchParams.difficulty) {
    filteredTreks = filteredTreks.filter(trek => 
      trek.difficulty === resolvedSearchParams.difficulty
    );
  }
  
  if (resolvedSearchParams.featured === 'true') {
    filteredTreks = filteredTreks.filter(trek => trek.featured);
  }

  // Sort options
  const sortBy = resolvedSearchParams.sort || 'name';
  switch (sortBy) {
    case 'duration':
      filteredTreks.sort((a, b) => (a.duration || 0) - (b.duration || 0));
      break;
    case 'altitude':
      filteredTreks.sort((a, b) => (b.maxAltitude || 0) - (a.maxAltitude || 0));
      break;
    case 'price':
      filteredTreks.sort((a, b) => (a.pricing?.priceFrom || 0) - (b.pricing?.priceFrom || 0));
      break;
    case 'popularity':
      filteredTreks.sort((a, b) => (b.popularityScore || 0) - (a.popularityScore || 0));
      break;
    default:
      filteredTreks.sort((a, b) => a.title.localeCompare(b.title));
  }

  // Pagination
  const limit = 6; // Per page limit
  const page = parseInt(resolvedSearchParams.page) || 1;
  const skip = (page - 1) * limit;
  const total = filteredTreks.length;
  const totalPages = Math.ceil(total / limit);
  const paginatedTreks = filteredTreks.slice(skip, skip + limit);

  // Fetch featured regions
  const featuredRegions = await Region.find({
    visible: true,
    featured: true
  })
    .select('name slug image country accessibility featured trekStats translations')
    .populate('countryId', 'name slug')
    .sort({ order: 1, popularityScore: -1 })
    .limit(6)
    .lean();

  // Get trek counts for featured regions
  const featuredRegionIds = featuredRegions.map(region => region._id);
  const trekCounts = await Trek.aggregate([
    {
      $match: {
        regionId: { $in: featuredRegionIds },
        visible: true,
        status: 'active'
      }
    },
    {
      $group: {
        _id: '$regionId',
        count: { $sum: 1 }
      }
    }
  ]);

  // Create a map for quick lookup
  const trekStatsMap = {};
  trekCounts.forEach(stat => {
    trekStatsMap[stat._id.toString()] = stat;
  });

  // Enhance featured regions with stats
  const featuredRegionsWithStats = featuredRegions.map(region => {
    const translatedRegion = getTranslatedRegion(region, language);
    return {
      ...translatedRegion,
      _id: region._id.toString(),
      country: region.countryId?.slug || region.country,
      trekStats: trekStatsMap[region._id.toString()] || { count: 0 }
    };
  });

  // Menu data already fetched in parallel above

  // Serialize data for client
  const serializedTreks = serializeForClient(paginatedTreks.map(toCardFields));
  const serializedCountries = serializeForClient(translatedCountries.map(toOption));
  const serializedRegions = serializeForClient(translatedRegions.map(toOption));
  const serializedFeaturedRegions = serializeForClient(featuredRegionsWithStats.map(toCardFields));

  // Generate structured data for SEO
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Trekking Adventures',
    description: `Explore ${allTreks.length} incredible trekking adventures across the Himalayas`,
    url: 'https://www.yatrahimalaya.com/treks',
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: allTreks.length,
      itemListElement: paginatedTreks.slice(0, 10).map((trek, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'TouristTrip',
          name: trek.title,
          description: trek.description || trek.shortDescription,
          url: `https://www.yatrahimalaya.com/${trek.country}/${trek.region}/${trek.slug}`,
          duration: trek.duration ? `P${trek.duration}D` : undefined,
          offers: trek.pricing?.priceFrom ? {
            '@type': 'Offer',
            price: trek.pricing.priceFrom,
            priceCurrency: trek.pricing.currency || 'USD'
          } : undefined
        }
      }))
    }
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <CompactAppealingNavbar />
      {/* The wrapper stops the sticky filter bar at the end of the list */}
      <div>
        <TreksPageClient 
          treks={serializedTreks}
          countries={serializedCountries}
          regions={serializedRegions}
          allTreksCount={allTreks.length}
          filteredCount={filteredTreks.length}
          featuredTreksCount={allTreks.filter(t => t.featured).length}
          searchParams={resolvedSearchParams}
          featuredRegions={serializedFeaturedRegions}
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
      <TreksFooterCTA />
      <Footer />
    </>
  );
}

