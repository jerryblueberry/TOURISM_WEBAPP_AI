import { notFound } from 'next/navigation';
import Image from '@/components/SiteImage';
import Link from 'next/link';
import connectDB from '@/lib/mongodb';
import Country from '@/models/Country';
import Region from '@/models/Region';
import Trek from '@/models/Trek';
import CompactAppealingNavbar from "@/app/components/CompactAppealingNavbar";
import TrekFilters from '@/app/components/TrekFilters';
import Footer from "@/app/components/Footer";
import { withStaticParams } from '@/lib/staticParams';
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
  Calendar,
  Thermometer,
  Shield,
  Camera,
  Award,
  TrendingUp,
  Navigation,
  Globe,
  DollarSign,
  Heart,
  Zap
} from 'lucide-react';

// Revalidate trek listing pages periodically (ISR) for better SEO + performance
// Keeps static HTML cached at the edge while allowing fresh data after revalidation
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
  
  const country = await Country.findOne({ slug: resolvedParams.country, visible: true });
  
  if (!country) {
    return {
      title: 'Country Not Found',
    };
  }

  return {
    title: `${country.name} Treks - All Trekking Adventures`,
    description: `Discover all trekking adventures in ${country.name}. From easy day hikes to challenging expeditions, find your perfect trek with detailed information and booking options.`,
    keywords: [country.name, 'treks', 'trekking', 'hiking', 'adventure', 'mountains', 'expeditions'],
    openGraph: {
      title: `${country.name} Treks - Complete Adventure Guide`,
      description: `Explore all trekking adventures in ${country.name}.`,
      images: country.image ? [{ url: country.image, width: 1200, height: 630 }] : [],
      type: 'website',
    },
    alternates: {
      canonical: `/${resolvedParams.country}/treks`,
    },
  };
}

export default async function TreksPage({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  await connectDB();

  // Fetch country data
  const country = await Country.findOne({ 
    slug: resolvedParams.country, 
    visible: true 
  }).lean();
  
  if (!country) {
    notFound();
  }

  // Fetch all treks for this country
  const treks = await Trek.find({ 
    country: country.slug, 
    visible: true,
    status: 'active'
  })
    .populate('regionId', 'name slug')
    .sort({ featured: -1, order: 1, name: 1 })
    .lean();

  // Fetch regions for filtering
  const regions = await Region.find({ 
    countryId: country._id, 
    visible: true 
  })
    .select('name slug')
    .sort({ name: 1 })
    .lean();


  // Ensure regions passed to client TrekFilters are plain serializable objects
  const safeRegions = regions.map(region => ({
    id: region._id.toString(),
    name: region.name,
    slug: region.slug,
  }));

  // Filter and sort treks based on search params
  let filteredTreks = treks;
  
  // Apply filters
  if (resolvedSearchParams.region) {
    filteredTreks = filteredTreks.filter(trek => trek.region === resolvedSearchParams.region);
  }
  
  if (resolvedSearchParams.difficulty) {
    filteredTreks = filteredTreks.filter(trek => trek.difficulty === resolvedSearchParams.difficulty);
  }
  
  if (resolvedSearchParams.category) {
    filteredTreks = filteredTreks.filter(trek => trek.category === resolvedSearchParams.category);
  }
  
  if (resolvedSearchParams.featured === 'true') {
    filteredTreks = filteredTreks.filter(trek => trek.featured);
  }
  
  if (resolvedSearchParams.popular === 'true') {
    filteredTreks = filteredTreks.filter(trek => trek.popular);
  }

  // Duration filter
  if (resolvedSearchParams.duration) {
    const duration = parseInt(resolvedSearchParams.duration);
    filteredTreks = filteredTreks.filter(trek => {
      if (duration <= 7) return trek.duration <= 7;
      if (duration <= 14) return trek.duration > 7 && trek.duration <= 14;
      if (duration <= 21) return trek.duration > 14 && trek.duration <= 21;
      return trek.duration > 21;
    });
  }

  // Sort options
  const sortBy = resolvedSearchParams.sort || 'featured';
  switch (sortBy) {
    case 'name':
      filteredTreks.sort((a, b) => a.title.localeCompare(b.title));
      break;
    case 'duration':
      filteredTreks.sort((a, b) => a.duration - b.duration);
      break;
    case 'difficulty': {
      const difficultyOrder = { 'Easy': 1, 'Moderate': 2, 'Hard': 3, 'Expert': 4 };
      filteredTreks.sort((a, b) => (difficultyOrder[a.difficulty] || 0) - (difficultyOrder[b.difficulty] || 0));
      break;
    }
    case 'price':
      filteredTreks.sort((a, b) => (a.pricing?.priceFrom || 0) - (b.pricing?.priceFrom || 0));
      break;
    case 'altitude':
      filteredTreks.sort((a, b) => (b.maxAltitude || 0) - (a.maxAltitude || 0));
      break;
    default:
      filteredTreks.sort((a, b) => {
        if (a.featured && !b.featured) return -1;
        if (!a.featured && b.featured) return 1;
        return (a.order || 0) - (b.order || 0);
      });
  }

  // Pagination - SEO & performance friendly
  const totalTreksCount = filteredTreks.length;
  const pageSize = 9;
  const rawPage = parseInt(resolvedSearchParams.page, 10);
  const currentPage = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const totalPages = Math.max(1, Math.ceil(totalTreksCount / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedTreks = filteredTreks.slice(startIndex, startIndex + pageSize);

  // Helper to keep filters while changing page
  const buildTreksPageHref = (pageNumber) => {
    const params = new URLSearchParams();
    if (resolvedSearchParams.region) params.set('region', resolvedSearchParams.region);
    if (resolvedSearchParams.difficulty) params.set('difficulty', resolvedSearchParams.difficulty);
    if (resolvedSearchParams.category) params.set('category', resolvedSearchParams.category);
    if (resolvedSearchParams.featured) params.set('featured', resolvedSearchParams.featured);
    if (resolvedSearchParams.popular) params.set('popular', resolvedSearchParams.popular);
    if (resolvedSearchParams.duration) params.set('duration', resolvedSearchParams.duration);
    if (resolvedSearchParams.sort) params.set('sort', resolvedSearchParams.sort);
    if (pageNumber > 1) params.set('page', String(pageNumber));
    const query = params.toString();
    const basePath = `/${country.slug}/treks`;
    return query ? `${basePath}?${query}` : basePath;
  };

  const TrekCard = ({ trek, index }) => (
    <Link
      href={`/${country.slug}/${trek.region}/${trek.slug}`}
      className="group bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
    >
      {trek.featuredImage && (
        <div className="relative h-64 overflow-hidden">
          <Image
            src={trek.featuredImage}
            alt={trek.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          
          {/* Badges */}
          <div className="absolute top-4 left-4 flex flex-col space-y-2">
            {trek.featured && (
              <span className="px-3 py-1 bg-yellow-500 text-white text-xs font-medium rounded-full flex items-center">
                <Star className="w-3 h-3 mr-1" />
                Featured
              </span>
            )}
            {trek.popular && (
              <span className="px-3 py-1 bg-red-500 text-white text-xs font-medium rounded-full flex items-center">
                <TrendingUp className="w-3 h-3 mr-1" />
                Popular
              </span>
            )}
          </div>
          
          {/* Difficulty Badge */}
          <div className="absolute top-4 right-4">
            <span className={`px-3 py-1 text-xs font-medium rounded-full text-white ${
              trek.difficulty === 'Easy' ? 'bg-green-500' :
              trek.difficulty === 'Moderate' ? 'bg-yellow-500' :
              trek.difficulty === 'Hard' ? 'bg-orange-500' : 'bg-red-500'
            }`}>
              {trek.difficulty}
            </span>
          </div>
          
          {/* Duration Badge */}
          <div className="absolute bottom-4 right-4">
            <span className="bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-medium">
              {trek.duration} days
            </span>
          </div>
        </div>
      )}
      
      <div className="p-6">
        {/* Title and Region */}
        <div className="mb-4">
          <h3 className="text-xl font-semibold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
            {trek.title}
          </h3>
          <div className="flex items-center text-sm text-gray-600">
            <MapPin className="w-4 h-4 mr-1" />
            {trek.region}
          </div>
        </div>
        
        {/* Trek Stats */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          {trek.maxAltitude && (
            <div className="flex items-center space-x-2">
              <Mountain className="w-4 h-4 text-gray-500" />
              <div>
                <p className="text-xs text-gray-500">Max Altitude</p>
                <p className="text-sm font-medium">{trek.maxAltitude.toLocaleString()}m</p>
              </div>
            </div>
          )}
          
          {trek.totalDistance && (
            <div className="flex items-center space-x-2">
              <Navigation className="w-4 h-4 text-gray-500" />
              <div>
                <p className="text-xs text-gray-500">Distance</p>
                <p className="text-sm font-medium">{trek.totalDistance}km</p>
              </div>
            </div>
          )}
        </div>
        
        {/* Category and Group Size */}
        <div className="flex items-center justify-between mb-4">
          {trek.category && (
            <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
              {trek.category}
            </span>
          )}
          
          {trek.groupSize && (
            <span className="text-sm text-gray-600 flex items-center">
              <Users className="w-4 h-4 mr-1" />
              {trek.groupSize.min}-{trek.groupSize.max} people
            </span>
          )}
        </div>
        
        {/* Description */}
        {trek.shortDescription && (
          <p className="text-gray-600 text-sm mb-4 line-clamp-2">
            {trek.shortDescription}
          </p>
        )}
        
        {/* Price and Action */}
        <div className="flex items-center justify-between">
         
          <span className="text-blue-600 group-hover:translate-x-1 transition-transform flex items-center">
            View Details <ArrowRight className="w-4 h-4 ml-1" />
          </span>
        </div>
      </div>
    </Link>
  );


  return (
    <>
      <CompactAppealingNavbar />
      
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-[#4d2c1a] via-[#6b3f2a] to-[#4d2c1a] text-white">
        <div className="absolute inset-0 bg-black/25" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center">
            <div className="inline-flex items-center space-x-3 mb-6">
              <span className="text-5xl">{country.flag}</span>
              <div className="h-12 w-px bg-white/30" />
              <div className="flex items-center space-x-2">
                <Mountain className="w-6 h-6" />
                <span className="text-lg font-medium">{country.name}</span>
              </div>
            </div>
            
            <h1 className="text-4xl md:text-6xl font-extrabold mb-6 tracking-tight">
              Trekking Adventures
            </h1>
            
            <p className="text-xl md:text-2xl mb-8 opacity-90 max-w-3xl mx-auto leading-relaxed">
              Discover {treks.length} trekking adventures in {country.name}, from gentle journeys to challenging high-altitude expeditions.
            </p>
            
            {/* Quick Stats - Brown theme */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
              <div className="bg-amber-50/15 backdrop-blur-sm rounded-xl p-4 border border-amber-100/40">
                <div className="text-2xl font-bold">{treks.length}</div>
                <div className="text-sm opacity-90">Total Treks</div>
              </div>
              <div className="bg-amber-50/15 backdrop-blur-sm rounded-xl p-4 border border-amber-100/40">
                <div className="text-2xl font-bold">
                  {treks.filter(t => t.featured).length}
                </div>
                <div className="text-sm opacity-90">Featured</div>
              </div>
              <div className="bg-amber-50/15 backdrop-blur-sm rounded-xl p-4 border border-amber-100/40">
                <div className="text-2xl font-bold">
                  {Math.round(treks.reduce((sum, trek) => sum + trek.duration, 0) / treks.length)}
                </div>
                <div className="text-sm opacity-90">Avg Duration</div>
              </div>
              <div className="bg-amber-50/15 backdrop-blur-sm rounded-xl p-4 border border-amber-100/40">
                <div className="text-2xl font-bold">
                  {Math.round(treks.reduce((sum, trek) => sum + (trek.maxAltitude || 0), 0) / treks.length / 1000)}k
                </div>
                <div className="text-sm opacity-90">Avg Max Alt</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filters & Sorting */}
      <section className="bg-white border-b border-amber-100/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <TrekFilters countrySlug={country.slug} regions={safeRegions} />
        </div>
      </section>

      {/* Treks Grid */}
      <section className="py-16 bg-gradient-to-b from-amber-50/40 via-white to-amber-50/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {paginatedTreks.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {paginatedTreks.map((trek, index) => (
                <TrekCard key={trek._id} trek={trek} index={index} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="w-24 h-24 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
                <Mountain className="w-12 h-12 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No treks found</h3>
              <p className="text-gray-600 mb-6">
                No treks match your current filters. Try adjusting your search criteria.
              </p>
              <Link
                href={`/${country.slug}/treks`}
                className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-[#4d2c1a] to-[#6b3f2a] text-amber-50 font-medium rounded-xl hover:from-[#6b3f2a] hover:to-[#4d2c1a] transition-colors shadow-md border border-amber-900/20"
              >
                <ArrowRight className="w-4 h-4 mr-2" />
                View All Treks
              </Link>
            </div>
          )}
        </div>

        {/* Pagination - Brown theme, SEO-friendly links */}
        {totalPages > 1 && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 flex flex-col items-center gap-4">
            <div className="text-sm text-amber-900/80">
              Page {safePage} of {totalPages} — {totalTreksCount} treks total
            </div>
            <nav
              className="inline-flex items-center gap-2 rounded-2xl bg-white/80 border border-amber-100 px-2 py-1 shadow-sm"
              aria-label="Treks pagination"
            >
              {/* Previous */}
              <Link
                href={safePage > 1 ? buildTreksPageHref(safePage - 1) : '#'}
                aria-disabled={safePage === 1}
                className={`inline-flex items-center px-3 py-1.5 rounded-xl text-sm font-medium ${
                  safePage === 1
                    ? 'text-amber-300 cursor-default'
                    : 'text-amber-900 hover:bg-amber-50 cursor-pointer'
                }`}
              >
                ‹ Previous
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
                    href={buildTreksPageHref(pageNumber)}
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
                href={safePage < totalPages ? buildTreksPageHref(safePage + 1) : '#'}
                aria-disabled={safePage === totalPages}
                className={`inline-flex items-center px-3 py-1.5 rounded-xl text-sm font-medium ${
                  safePage === totalPages
                    ? 'text-amber-300 cursor-default'
                    : 'text-amber-900 hover:bg-amber-50 cursor-pointer'
                }`}
              >
                Next ›
              </Link>
            </nav>
          </div>
        )}
      </section>

      {/* Call to Action */}
      <section className="bg-gradient-to-br from-amber-50 via-white to-amber-100 py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-[#4d2c1a] mb-4">
            Need Help Choosing?
          </h2>
          <p className="text-xl text-[#6b3f2a] mb-8">
            Our adventure experts can help you find the perfect trek for your experience level and interests.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href={`/${country.slug}/regions`}
              className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-[#4d2c1a] to-[#6b3f2a] text-amber-50 font-semibold rounded-xl hover:from-[#6b3f2a] hover:to-[#4d2c1a] transition-colors shadow-md border border-amber-900/20"
            >
              <MapPin className="w-5 h-5 mr-2" />
              Browse by Region
            </Link>
            <Link
              href={`/${country.slug}`}
              className="inline-flex items-center px-8 py-4 bg-white text-[#4d2c1a] font-semibold rounded-xl hover:bg-amber-50 transition-colors border border-amber-200 shadow-sm"
            >
              <Globe className="w-5 h-5 mr-2" />
              Country Overview
            </Link>
          </div>
        </div>
      </section>

      {/* Footer - Brown theme, fully translated & optimized */}
      <Footer />

      {/* Structured Data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ItemList",
            "name": `${country.name} Trekking Adventures`,
            "description": `Complete list of trekking adventures in ${country.name}`,
            "url": `https://www.yatrahimalaya.com/${country.slug}/treks`,
            "numberOfItems": treks.length,
            "itemListElement": treks.map((trek, index) => ({
              "@type": "ListItem",
              "position": index + 1,
              "name": trek.title,
              "description": trek.description,
              "url": `https://www.yatrahimalaya.com/${country.slug}/${trek.region}/${trek.slug}`,
              "image": trek.featuredImage,
              "offers": trek.pricing?.priceFrom ? {
                "@type": "Offer",
                "price": trek.pricing.priceFrom,
                "priceCurrency": "USD"
              } : undefined
            }))
          })
        }}
      />
    </>
  );
}
