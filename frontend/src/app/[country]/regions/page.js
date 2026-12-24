import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import Image from '@/components/SiteImage';
import Link from 'next/link';
import connectDB from '@/lib/mongodb';
import Country from '@/models/Country';
import Region from '@/models/Region';
import Trek from '@/models/Trek';
import CompactAppealingNavbar from "@/app/components/CompactAppealingNavbar";
import RegionFooterCTA from "@/app/components/Regions/RegionFooterCTA";
import RegionFilters from '@/app/components/RegionFilters';
import { getTranslatedCountry } from '@/lib/translationHelpers/country';
import { getTranslatedRegion } from '@/lib/translationHelpers/region';
import { getLanguageFromCookies } from '@/lib/translationHelpers';
import { 
  MapPin, 
  Mountain, 
  Users, 
  Clock, 
  Star,
  Eye,
  ArrowRight,
  Filter,
  Search,
  Grid,
  List,
  Calendar,
  Thermometer,
  Shield,
  Camera,
  Award,
  TrendingUp,
  Navigation,
  Globe
} from 'lucide-react';
import Footer from '@/app/components/Footer';
import { withStaticParams } from '@/lib/staticParams';

// Revalidate region listing pages periodically (ISR) for SEO + performance
// Serves cached HTML at the edge while keeping data reasonably fresh
export const revalidate = 3600; // 1 hour

export async function generateStaticParams() {
  return withStaticParams(async () => {
    await connectDB();
    const countries = await Country.find({ visible: true }).select('slug').lean();
    return countries.map((country) => ({ country: country.slug }));
  });
}

// Generate metadata for SEO
export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  await connectDB();
  
  // Get language from cookies for metadata
  const cookieStore = await cookies();
  const language = getLanguageFromCookies(cookieStore);
  
  const country = await Country.findOne({ slug: resolvedParams.country, visible: true }).lean();
  
  if (!country) {
    const isFrench = language === 'fr';
    return {
      title: isFrench ? 'Pays introuvable' : 'Country Not Found',
    };
  }

  // Get translated country for metadata
  const translatedCountry = getTranslatedCountry(country, language);

  const isFrench = language === 'fr';
  const baseTitle = isFrench
    ? `${translatedCountry.name} — Régions de Trekking`
    : `${translatedCountry.name} Regions - Explore All Trekking Areas`;
  const baseDescription = isFrench
    ? `Découvrez toutes les régions de trekking au ${translatedCountry.name}. Trouvez la destination idéale pour votre prochaine aventure avec des informations détaillées sur chaque région.`
    : `Discover all regions in ${translatedCountry.name} for trekking and adventure. Find the perfect destination for your next adventure with detailed information about each region.`;

  return {
    title: baseTitle,
    description: baseDescription,
    keywords: isFrench
      ? [translatedCountry.name, 'régions', 'trekking', 'destinations aventure', 'guide de voyage']
      : [translatedCountry.name, 'regions', 'trekking areas', 'adventure destinations', 'travel guide'],
    openGraph: {
      title: isFrench
        ? `${translatedCountry.name} — Guide Complet des Régions`
        : `${translatedCountry.name} Regions - Complete Guide`,
      description: isFrench
        ? `Explorez toutes les régions de trekking au ${translatedCountry.name}.`
        : `Explore all regions in ${translatedCountry.name} for trekking and adventure.`,
      images: translatedCountry.image ? [{ url: translatedCountry.image, width: 1200, height: 630 }] : [],
      type: 'website',
    },
    alternates: {
      canonical: `/${resolvedParams.country}/regions`,
    },
  };
}

/**
 * Serialize MongoDB objects to plain JavaScript objects
 * Converts ObjectIds, Dates, Maps, and other special types to serializable values
 */
function serializeForClient(obj) {
  if (obj === null || obj === undefined) {
    return obj;
  }
  
  // Handle arrays
  if (Array.isArray(obj)) {
    return obj.map(item => serializeForClient(item));
  }
  
  // Handle objects
  if (typeof obj === 'object') {
    // Handle MongoDB ObjectId
    if (
      (obj.constructor && obj.constructor.name === 'ObjectId') ||
      (obj._bsontype === 'ObjectId') ||
      (typeof obj.toHexString === 'function')
    ) {
      return obj.toString();
    }
    
    // Handle Date objects
    if (obj instanceof Date) {
      return obj.toISOString();
    }
    
    // Handle Map objects (like translations Map from Mongoose)
    if (obj instanceof Map) {
      const plainObj = {};
      for (const [key, value] of obj.entries()) {
        plainObj[key] = serializeForClient(value);
      }
      return plainObj;
    }
    
    // Handle Buffer objects
    if (Buffer.isBuffer(obj)) {
      return obj.toString();
    }
    
    // Handle regular objects
    const serialized = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key) && key !== 'toJSON') {
        serialized[key] = serializeForClient(obj[key]);
      }
    }
    return serialized;
  }
  
  // Return primitives as-is
  return obj;
}

export default async function RegionsPage({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  await connectDB();

  // Get language from cookies
  const cookieStore = await cookies();
  const language = getLanguageFromCookies(cookieStore);

  // Fetch country data
  const country = await Country.findOne({ 
    slug: resolvedParams.country, 
    visible: true 
  }).lean();
  
  if (!country) {
    notFound();
  }

  // Get translated country
  const translatedCountry = getTranslatedCountry(country, language);

  // Fetch regions, trek stats, and menu data in parallel for better performance
  const [regions, trekCounts] = await Promise.all([
    Region.find({ 
      countryId: country._id, 
      visible: true 
    })
      .sort({ order: 1, name: 1 })
      .lean(),
    Trek.aggregate([
      {
        $match: {
          regionId: { $in: (await Region.find({ countryId: country._id, visible: true }).lean()).map((region) => region._id) },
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
    ])
  ]);

  // Translate all regions
  const translatedRegions = regions.map(region => getTranslatedRegion(region, language));

  // Create a map for quick lookup
  const trekStatsMap = {};
  trekCounts.forEach(stat => {
    trekStatsMap[stat._id.toString()] = stat;
  });

  // Enhance translated regions with trek statistics
  const regionsWithStats = translatedRegions.map(region => ({
    ...region,
    trekStats: trekStatsMap[region._id.toString()] || {
      count: 0,
      featuredCount: 0,
      avgDuration: 0,
      avgPrice: 0
    }
  }));

  // Ensure all data used in React tree is plain-serializable for client boundaries
  const safeRegionsWithStats = serializeForClient(regionsWithStats);

  // Filter and sort regions based on search params
  let filteredRegions = safeRegionsWithStats;
  
  // Apply filters
  if (resolvedSearchParams.featured === 'true') {
    filteredRegions = filteredRegions.filter(region => region.featured);
  }
  
  if (resolvedSearchParams.difficulty) {
    filteredRegions = filteredRegions.filter(region => 
      region.trekStats.count > 0 && 
      region.trekking?.difficulty === resolvedSearchParams.difficulty
    );
  }

  // Sort options
  const sortBy = resolvedSearchParams.sort || 'name';
  switch (sortBy) {
    case 'treks':
      filteredRegions.sort((a, b) => b.trekStats.count - a.trekStats.count);
      break;
    case 'altitude':
      filteredRegions.sort((a, b) => (b.altitude?.max || 0) - (a.altitude?.max || 0));
      break;
    case 'popularity':
      filteredRegions.sort((a, b) => (b.stats?.popularityScore || 0) - (a.stats?.popularityScore || 0));
      break;
    default:
      filteredRegions.sort((a, b) => a.name.localeCompare(b.name));
  }

  // Pagination - SEO & performance friendly
  const totalRegionsCount = filteredRegions.length;
  const pageSize = 9;
  const rawPage = parseInt(resolvedSearchParams.page, 10);
  const currentPage = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const totalPages = Math.max(1, Math.ceil(totalRegionsCount / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedRegions = filteredRegions.slice(startIndex, startIndex + pageSize);

  // Helper to keep filters while changing page
  const buildPageHref = (pageNumber) => {
    const params = new URLSearchParams();
    if (resolvedSearchParams.featured) params.set('featured', resolvedSearchParams.featured);
    if (resolvedSearchParams.difficulty) params.set('difficulty', resolvedSearchParams.difficulty);
    if (resolvedSearchParams.sort) params.set('sort', resolvedSearchParams.sort);
    if (pageNumber > 1) params.set('page', String(pageNumber));
    const query = params.toString();
    const basePath = `/${country.slug}/regions`;
    return query ? `${basePath}?${query}` : basePath;
  };

  const RegionCard = ({ region, index, language, translatedCountry, country }) => {
    const regionSlug = region.slug || region.name?.toLowerCase().replace(/\s+/g, '-');
    const countrySlug = translatedCountry.slug || country.slug;
    
    return (
      <Link
        href={`/${countrySlug}/${regionSlug}`}
        className="group bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
      >
        {region.image && (
          <div className="relative h-64 overflow-hidden">
            <Image
              src={region.image}
              alt={region.name}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            
            {/* Featured Badge */}
            {region.featured && (
              <div className="absolute top-4 left-4">
                <span className="px-3 py-1 bg-yellow-500 text-white text-xs font-medium rounded-full flex items-center">
                  <Star className="w-3 h-3 mr-1" />
                  {language === 'fr' ? 'En Vedette' : 'Featured'}
                </span>
              </div>
            )}
            
            {/* Trek Count Badge */}
            <div className="absolute top-4 right-4">
              <span className="bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-medium">
                {region.trekStats.count} {language === 'fr' ? 'randonnées' : 'treks'}
              </span>
            </div>
            
            {/* Region Name Overlay */}
            <div className="absolute bottom-4 left-4 right-4">
              <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-yellow-300 transition-colors">
                {region.name}
              </h3>
              {region.shortDescription && (
                <p className="text-white/90 text-sm line-clamp-2">
                  {region.shortDescription}
                </p>
              )}
            </div>
          </div>
        )}
        
        <div className="p-6">
          {/* Region Stats */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            {region.altitude?.max && (
              <div className="flex items-center space-x-2">
                <Mountain className="w-4 h-4 text-gray-500" />
                <div>
                  <p className="text-xs text-gray-500">{language === 'fr' ? 'Altitude Max' : 'Max Altitude'}</p>
                  <p className="text-sm font-medium">{Math.round(region.altitude.max/1000)}k m</p>
                </div>
              </div>
            )}
            
            {region.trekStats.avgDuration > 0 && (
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4 text-gray-500" />
                <div>
                  <p className="text-xs text-gray-500">{language === 'fr' ? 'Durée Moy.' : 'Avg Duration'}</p>
                  <p className="text-sm font-medium">{Math.round(region.trekStats.avgDuration)} {language === 'fr' ? 'jours' : 'days'}</p>
                </div>
              </div>
            )}
          </div>
          
          {/* Accessibility & Difficulty */}
          <div className="flex items-center justify-between mb-4">
            {region.accessibility && (
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                region.accessibility === 'easy' ? 'bg-green-100 text-green-800' :
                region.accessibility === 'moderate' ? 'bg-yellow-100 text-yellow-800' :
                region.accessibility === 'difficult' ? 'bg-orange-100 text-orange-800' :
                'bg-red-100 text-red-800'
              }`}>
                {language === 'fr' 
                  ? (region.accessibility === 'easy' ? 'Facile' :
                     region.accessibility === 'moderate' ? 'Modéré' :
                     region.accessibility === 'difficult' ? 'Difficile' : 'Extrême')
                  : region.accessibility
                }
              </span>
            )}
            
            {region.trekStats.avgPrice > 0 && (
              <span className="text-sm font-medium text-blue-600">
                {language === 'fr' ? 'À partir de' : 'From'} ${Math.round(region.trekStats.avgPrice)}
              </span>
            )}
          </div>
          
          {/* Description */}
          {region.description && (
            <p className="text-gray-600 text-sm mb-4 line-clamp-2">
              {region.description}
            </p>
          )}
          
          {/* Action Button */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">
              {region.trekStats.featuredCount > 0 && (
                <span className="flex items-center">
                  <Star className="w-3 h-3 mr-1 text-yellow-500" />
                  {region.trekStats.featuredCount} {language === 'fr' ? 'en vedette' : 'featured'}
                </span>
              )}
            </span>
            <span className="text-blue-600 group-hover:translate-x-1 transition-transform flex items-center">
              {language === 'fr' ? 'Explorer' : 'Explore'} <ArrowRight className="w-4 h-4 ml-1" />
            </span>
          </div>
        </div>
      </Link>
    );
  };


  return (
    <>
      <CompactAppealingNavbar />
      
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-[#4d2c1a] via-[#6b3f2a] to-[#4d2c1a] text-white">
        <div className="absolute inset-0 bg-black/25" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center">
            <div className="inline-flex items-center space-x-3 mb-6">
              <span className="text-5xl">{translatedCountry.flag || country.flag}</span>
              <div className="h-12 w-px bg-white/30" />
              <div className="flex items-center space-x-2">
                <MapPin className="w-6 h-6" />
                <span className="text-lg font-medium">{translatedCountry.name}</span>
              </div>
            </div>
            
            <h1 className="text-4xl md:text-6xl font-extrabold mb-6 tracking-tight">
              {language === 'fr' ? 'Explorer les Régions' : 'Explore Regions'}
            </h1>
            
            <p className="text-xl md:text-2xl mb-8 opacity-90 max-w-3xl mx-auto leading-relaxed">
              {language === 'fr' 
                ? `Découvrez ${regions.length} régions incroyables au ${translatedCountry.name}, chacune offrant des expériences de trekking uniques et des paysages à couper le souffle.`
                : `Discover ${regions.length} amazing regions in ${translatedCountry.name}, each offering unique trekking experiences and breathtaking landscapes.`
              }
            </p>
            
            {/* Quick Stats - Brown theme */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
              <div className="bg-amber-50/15 backdrop-blur-sm rounded-xl p-4 border border-amber-100/40">
                <div className="text-2xl font-bold">{regions.length}</div>
                <div className="text-sm opacity-90">{language === 'fr' ? 'Régions' : 'Regions'}</div>
              </div>
              <div className="bg-amber-50/15 backdrop-blur-sm rounded-xl p-4 border border-amber-100/40">
                <div className="text-2xl font-bold">
                  {safeRegionsWithStats.reduce((sum, region) => sum + (region.trekStats?.count || 0), 0)}
                </div>
                <div className="text-sm opacity-90">{language === 'fr' ? 'Randonnées Totales' : 'Total Treks'}</div>
              </div>
              <div className="bg-amber-50/15 backdrop-blur-sm rounded-xl p-4 border border-amber-100/40">
                <div className="text-2xl font-bold">
                  {safeRegionsWithStats.filter(r => r.featured).length}
                </div>
                <div className="text-sm opacity-90">{language === 'fr' ? 'En Vedette' : 'Featured'}</div>
              </div>
              <div className="bg-amber-50/15 backdrop-blur-sm rounded-xl p-4 border border-amber-100/40">
                <div className="text-2xl font-bold">
                  {regions.length > 0
                    ? Math.round(
                        safeRegionsWithStats.reduce(
                          (sum, region) => sum + (region.altitude?.max || 0),
                          0
                        ) / regions.length / 1000
                      )
                    : 0}k
                </div>
                <div className="text-sm opacity-90">{language === 'fr' ? 'Alt. Max Moy.' : 'Avg Max Alt'}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filters & Sorting */}
      <section className="bg-white border-b border-amber-100/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <RegionFilters countrySlug={country.slug} />
        </div>
      </section>

      {/* Regions Grid */}
      <section className="py-16 bg-gradient-to-b from-amber-50/40 via-white to-amber-50/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {paginatedRegions.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {paginatedRegions.map((region, index) => (
                <RegionCard 
                  key={region._id} 
                  region={region} 
                  index={index}
                  language={language}
                  translatedCountry={translatedCountry}
                  country={country}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="w-24 h-24 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
                <MapPin className="w-12 h-12 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                {language === 'fr' ? 'Aucune région trouvée' : 'No regions found'}
              </h3>
              <p className="text-gray-600 mb-6">
                {resolvedSearchParams.featured === 'true' 
                  ? (language === 'fr' 
                      ? "Aucune région en vedette disponible pour ce pays."
                      : "No featured regions available for this country.")
                  : (language === 'fr'
                      ? "Aucune région n'est actuellement disponible pour ce pays."
                      : "No regions are currently available for this country.")
                }
              </p>
              <Link
                href={`/${translatedCountry.slug || country.slug}`}
                className="inline-flex items-center px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
              >
                <ArrowRight className="w-4 h-4 mr-2" />
                {language === 'fr' ? `Retour à ${translatedCountry.name}` : `Back to ${translatedCountry.name}`}
              </Link>
            </div>
          )}
        </div>

        {/* Pagination - Brown theme, SEO-friendly links */}
        {totalPages > 1 && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 flex flex-col items-center gap-4">
            <div className="text-sm text-amber-900/80">
              {language === 'fr'
                ? `Page ${safePage} sur ${totalPages} — ${totalRegionsCount} régions au total`
                : `Page ${safePage} of ${totalPages} — ${totalRegionsCount} regions total`}
            </div>
            <nav
              className="inline-flex items-center gap-2 rounded-2xl bg-white/80 border border-amber-100 px-2 py-1 shadow-sm"
              aria-label={language === 'fr' ? 'Pagination des régions' : 'Regions pagination'}
            >
              {/* Previous */}
              <Link
                href={safePage > 1 ? buildPageHref(safePage - 1) : '#'}
                aria-disabled={safePage === 1}
                className={`inline-flex items-center px-3 py-1.5 rounded-xl text-sm font-medium ${
                  safePage === 1
                    ? 'text-amber-300 cursor-default'
                    : 'text-amber-900 hover:bg-amber-50 cursor-pointer'
                }`}
              >
                ‹ {language === 'fr' ? 'Précédent' : 'Previous'}
              </Link>

              {/* Page numbers (compact) */}
              {Array.from({ length: totalPages }).map((_, index) => {
                const pageNumber = index + 1;
                if (
                  pageNumber !== 1 &&
                  pageNumber !== totalPages &&
                  Math.abs(pageNumber - safePage) > 1
                ) {
                  if (
                    (pageNumber === 2 && safePage > 3) ||
                    (pageNumber === totalPages - 1 && safePage < totalPages - 2)
                  ) {
                    return (
                      <span
                        key={pageNumber}
                        className="px-2 text-xs text-amber-500 select-none"
                        aria-hidden="true"
                      >
                        …
                      </span>
                    );
                  }
                  return null;
                }

                const isActive = pageNumber === safePage;
                return (
                  <Link
                    key={pageNumber}
                    href={buildPageHref(pageNumber)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex items-center justify-center w-8 h-8 rounded-xl text-sm font-semibold ${
                      isActive
                        ? 'bg-gradient-to-r from-[#4d2c1a] to-[#6b3f2a] text-amber-50 shadow-sm'
                        : 'text-amber-900 hover:bg-amber-50'
                    }`}
                  >
                    {pageNumber}
                  </Link>
                );
              })}

              {/* Next */}
              <Link
                href={safePage < totalPages ? buildPageHref(safePage + 1) : '#'}
                aria-disabled={safePage === totalPages}
                className={`inline-flex items-center px-3 py-1.5 rounded-xl text-sm font-medium ${
                  safePage === totalPages
                    ? 'text-amber-300 cursor-default'
                    : 'text-amber-900 hover:bg-amber-50 cursor-pointer'
                }`}
              >
                {language === 'fr' ? 'Suivant' : 'Next'} ›
              </Link>
            </nav>
          </div>
        )}
      </section>

      {/* Premium Region Footer CTA with full translation support */}
      <RegionFooterCTA />
      <Footer/>

      {/* Structured Data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ItemList",
            "name": `${country.name} Regions`,
            "description": `Complete list of regions in ${country.name} for trekking and adventure`,
            "url": `https://www.yatrahimalaya.com/${country.slug}/regions`,
            "numberOfItems": regions.length,
            "itemListElement": regions.map((region, index) => ({
              "@type": "ListItem",
              "position": index + 1,
            "name": region.name,
            "description": region.description,
            "url": `https://www.yatrahimalaya.com/${translatedCountry.slug || country.slug}/${region.slug}`,
            "image": region.image
            }))
          })
        }}
      />
    </>
  );
}
