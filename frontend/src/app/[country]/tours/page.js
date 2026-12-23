import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import connectDB from '@/lib/mongodb';
import Country from '@/models/Country';
import Region from '@/models/Region';
import Tour from '@/models/Tour';
import CompactAppealingNavbar from "@/app/components/CompactAppealingNavbar";
import TourFilters from '@/app/components/TourFilters';
import Footer from "@/app/components/Footer";
import { withStaticParams } from '@/lib/staticParams';
import { 
  MapPin, 
  Camera, 
  Users, 
  Clock, 
  Star,
  ArrowRight,
  Calendar,
  Globe,
  DollarSign,
  TrendingUp,
  Eye,
  Heart,
  Award,
  Zap
} from 'lucide-react';

// Revalidate tour listing pages periodically (ISR) for better SEO + performance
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
    title: `${country.name} Tours & Packages - All Travel Experiences`,
    description: `Discover all tours and travel packages in ${country.name}. From cultural tours to adventure packages, helicopter tours to honeymoon specials, find your perfect journey with detailed information and booking options.`,
    keywords: [country.name, 'tours', 'packages', 'travel', 'adventure', 'cultural tours', 'helicopter tours', 'honeymoon packages'],
    openGraph: {
      title: `${country.name} Tours - Complete Travel Guide`,
      description: `Explore all tours and travel packages in ${country.name}.`,
      images: country.image ? [{ url: country.image, width: 1200, height: 630 }] : [],
      type: 'website',
    },
    alternates: {
      canonical: `/${resolvedParams.country}/tours`,
    },
  };
}

export default async function ToursPage({ params, searchParams }) {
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

  // Fetch all tours for this country (try both slug and ID for compatibility)
  const tours = await Tour.find({ 
    $or: [
      { country: country.slug },
      { countryId: country._id }
    ],
    'settings.visible': true,
    'settings.status': 'active'
  })
    .populate('regionId', 'name slug')
    .sort({ 'settings.featured': -1, 'settings.order': 1, title: 1 })
    .lean();

  // Fetch regions for filtering
  const regions = await Region.find({ 
    countryId: country._id, 
    visible: true 
  })
    .select('name slug')
    .sort({ name: 1 })
    .lean();


  // Ensure regions passed to client TourFilters are plain serializable objects
  const safeRegions = regions.map(region => ({
    id: region._id.toString(),
    name: region.name,
    slug: region.slug,
  }));

  // Filter and sort tours based on search params
  let filteredTours = tours;
  
  // Apply filters
  if (resolvedSearchParams.region) {
    filteredTours = filteredTours.filter(tour => 
      tour.region === resolvedSearchParams.region || tour.regionId?.slug === resolvedSearchParams.region
    );
  }
  
  if (resolvedSearchParams.type) {
    filteredTours = filteredTours.filter(tour => tour.type === resolvedSearchParams.type);
  }
  
  if (resolvedSearchParams.difficulty && resolvedSearchParams.difficulty !== 'N/A') {
    filteredTours = filteredTours.filter(tour => tour.difficulty === resolvedSearchParams.difficulty);
  }
  
  if (resolvedSearchParams.featured === 'true') {
    filteredTours = filteredTours.filter(tour => tour.settings?.featured);
  }
  
  if (resolvedSearchParams.popular === 'true') {
    filteredTours = filteredTours.filter(tour => tour.analytics?.viewCount > 100);
  }

  // Duration filter
  if (resolvedSearchParams.duration) {
    const duration = parseInt(resolvedSearchParams.duration);
    filteredTours = filteredTours.filter(tour => {
      const tourDays = tour.duration?.days || 0;
      if (duration <= 3) return tourDays <= 3;
      if (duration <= 7) return tourDays > 3 && tourDays <= 7;
      if (duration <= 14) return tourDays > 7 && tourDays <= 14;
      return tourDays > 14;
    });
  }

  // Sort options
  const sortBy = resolvedSearchParams.sort || 'featured';
  switch (sortBy) {
    case 'name':
      filteredTours.sort((a, b) => a.title.localeCompare(b.title));
      break;
    case 'duration':
      filteredTours.sort((a, b) => (a.duration?.days || 0) - (b.duration?.days || 0));
      break;
    case 'price':
      filteredTours.sort((a, b) => (a.price?.amount || 0) - (b.price?.amount || 0));
      break;
    default:
      filteredTours.sort((a, b) => {
        if (a.settings?.featured && !b.settings?.featured) return -1;
        if (!a.settings?.featured && b.settings?.featured) return 1;
        return (a.settings?.order || 0) - (b.settings?.order || 0);
      });
  }

  // Pagination - SEO & performance friendly
  const totalToursCount = filteredTours.length;
  const pageSize = 9;
  const rawPage = parseInt(resolvedSearchParams.page, 10);
  const currentPage = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const totalPages = Math.max(1, Math.ceil(totalToursCount / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedTours = filteredTours.slice(startIndex, startIndex + pageSize);

  // Helper to keep filters while changing page
  const buildToursPageHref = (pageNumber) => {
    const params = new URLSearchParams();
    if (resolvedSearchParams.region) params.set('region', resolvedSearchParams.region);
    if (resolvedSearchParams.type) params.set('type', resolvedSearchParams.type);
    if (resolvedSearchParams.difficulty) params.set('difficulty', resolvedSearchParams.difficulty);
    if (resolvedSearchParams.featured) params.set('featured', resolvedSearchParams.featured);
    if (resolvedSearchParams.popular) params.set('popular', resolvedSearchParams.popular);
    if (resolvedSearchParams.duration) params.set('duration', resolvedSearchParams.duration);
    if (resolvedSearchParams.sort) params.set('sort', resolvedSearchParams.sort);
    if (pageNumber > 1) params.set('page', String(pageNumber));
    const query = params.toString();
    const basePath = `/${country.slug}/tours`;
    return query ? `${basePath}?${query}` : basePath;
  };

  const TourCard = ({ tour, index }) => {
    const primaryImage = tour.images?.find(img => img.isPrimary)?.url || 
                         tour.heroImage?.url || 
                         tour.images?.[0]?.url;
    
    const regionName = tour.regionId?.name || '';
    
    const getTourTypeLabel = (type) => {
      const labels = {
        trek: 'Trek',
        helicopter: 'Helicopter Tour',
        honeymoon: 'Honeymoon',
        lodge: 'Lodge Stay',
        package: 'Package',
        tour: 'Tour',
        safari: 'Safari',
        expedition: 'Expedition',
        other: 'Experience'
      };
      return labels[type] || type;
    };

    const getTourTypeGradient = (type) => {
      const gradients = {
        trek: 'from-green-500 to-emerald-600',
        helicopter: 'from-blue-500 to-cyan-600',
        honeymoon: 'from-pink-500 to-rose-600',
        lodge: 'from-amber-500 to-orange-600',
        package: 'from-purple-500 to-violet-600',
        tour: 'from-indigo-500 to-blue-600',
        safari: 'from-yellow-500 to-amber-600',
        expedition: 'from-red-500 to-orange-600',
        other: 'from-gray-500 to-slate-600'
      };
      return gradients[type] || gradients.other;
    };

    return (
      <Link
        href={`/tours/${tour.slug}`}
        className="group relative overflow-hidden rounded-xl md:rounded-2xl shadow-lg border transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
        style={{
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
          borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
        }}
      >
        {primaryImage && (
          <div className="relative h-56 md:h-64 overflow-hidden">
            <Image
              src={primaryImage}
              alt={tour.title}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover group-hover:scale-110 transition-transform duration-500"
              loading="lazy"
              quality={80}
            />
            <div 
              className="absolute inset-0" 
              style={{
                background: 'linear-gradient(180deg, transparent 0%, rgb(var(--brand-ink-rgb, 59 36 22) / 0.4) 100%)'
              }}
            />
            
            {/* Badges */}
            <div className="absolute top-3 left-3 flex flex-col gap-2">
              {tour.settings?.featured && (
                <span 
                  className="px-2.5 py-1 text-xs font-bold rounded-lg text-white shadow-lg backdrop-blur-sm flex items-center w-fit"
                  style={{ background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.95) 0%, rgba(202, 138, 4, 1) 100%)' }}
                >
                  <Star className="w-3 h-3 mr-1" />
                  Featured
                </span>
              )}
              {tour.analytics?.viewCount > 100 && (
                <span 
                  className="px-2.5 py-1 text-xs font-bold rounded-lg text-white shadow-lg backdrop-blur-sm flex items-center w-fit"
                  style={{ background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.95) 0%, rgba(220, 38, 38, 1) 100%)' }}
                >
                  <TrendingUp className="w-3 h-3 mr-1" />
                  Popular
                </span>
              )}
            </div>
            
            {/* Type Badge */}
            <div className="absolute top-3 right-3">
              <span 
                className={`px-2.5 py-1 text-xs font-bold rounded-lg text-white shadow-lg backdrop-blur-sm bg-gradient-to-r ${getTourTypeGradient(tour.type)}`}
              >
                {getTourTypeLabel(tour.type)}
              </span>
            </div>
            
            {/* Duration Badge */}
            {tour.duration?.days > 0 && (
              <div className="absolute bottom-3 right-3">
                <span 
                  className="px-2.5 py-1 rounded-lg text-xs font-bold shadow-lg backdrop-blur-sm flex items-center"
                  style={{ background: 'rgba(255, 255, 255, 0.95)', color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)' }}
                >
                  <Clock className="w-3 h-3 mr-1" />
                  {tour.duration.days}D/{tour.duration.nights}N
                </span>
              </div>
            )}
          </div>
        )}
        
        <div className="p-4 md:p-5">
          {/* Title and Region */}
          <div className="mb-3">
            <h3 
              className="text-lg md:text-xl font-bold mb-2 group-hover:text-opacity-80 transition-opacity line-clamp-2"
              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)' }}
            >
              {tour.title}
            </h3>
            {regionName && (
              <div className="flex items-center text-xs md:text-sm" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}>
                <MapPin className="w-3.5 h-3.5 md:w-4 md:h-4 mr-1 flex-shrink-0" />
                <span className="font-medium">{regionName}</span>
              </div>
            )}
          </div>
          
          {/* Description */}
          {tour.description && (
            <p 
              className="text-xs md:text-sm mb-3 line-clamp-2 leading-relaxed"
              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.75)' }}
            >
              {tour.description}
            </p>
          )}
          
          {/* Stats */}
          <div className="flex items-center justify-between mb-3 pb-3 border-t pt-3" style={{ borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.2)' }}>
            {tour.groupSize && (
              <span className="text-xs md:text-sm flex items-center" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}>
                <Users className="w-3.5 h-3.5 md:w-4 md:h-4 mr-1" />
                {tour.groupSize.min}-{tour.groupSize.max}
              </span>
            )}
            
            {tour.difficulty && tour.difficulty !== 'N/A' && (
              <span 
                className="px-2 py-0.5 text-xs font-semibold rounded-md"
                style={{
                  background: tour.difficulty === 'Easy' ? 'rgba(34, 197, 94, 0.15)' :
                              tour.difficulty === 'Moderate' ? 'rgba(234, 179, 8, 0.15)' :
                              tour.difficulty === 'Challenging' ? 'rgba(249, 115, 22, 0.15)' :
                              tour.difficulty === 'Strenuous' ? 'rgba(239, 68, 68, 0.15)' :
                              'rgba(127, 29, 29, 0.15)',
                  color: tour.difficulty === 'Easy' ? 'rgb(22, 163, 74)' :
                         tour.difficulty === 'Moderate' ? 'rgb(202, 138, 4)' :
                         tour.difficulty === 'Challenging' ? 'rgb(234, 88, 12)' :
                         tour.difficulty === 'Strenuous' ? 'rgb(220, 38, 38)' :
                         'rgb(127, 29, 29)',
                  border: `1px solid ${
                    tour.difficulty === 'Easy' ? 'rgba(34, 197, 94, 0.3)' :
                    tour.difficulty === 'Moderate' ? 'rgba(234, 179, 8, 0.3)' :
                    tour.difficulty === 'Challenging' ? 'rgba(249, 115, 22, 0.3)' :
                    tour.difficulty === 'Strenuous' ? 'rgba(239, 68, 68, 0.3)' :
                    'rgba(127, 29, 29, 0.3)'
                  }`
                }}
              >
                {tour.difficulty}
              </span>
            )}
          </div>
          
          {/* Price and Action */}
          <div className="flex items-center justify-between">
            {tour.price?.amount > 0 && (
              <div>
                <div className="flex items-baseline">
                  <span 
                    className="text-xl md:text-2xl font-bold"
                    style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)' }}
                  >
                    ${tour.price.amount}
                  </span>
                  <span 
                    className="text-xs ml-1"
                    style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.6)' }}
                  >
                    /{tour.price.pricePer}
                  </span>
                </div>
                {tour.price.discount > 0 && (
                  <span className="text-xs font-semibold text-green-600">
                    {tour.price.discount}% off
                  </span>
                )}
              </div>
            )}
            
            <span 
              className="flex items-center text-xs md:text-sm font-semibold group-hover:translate-x-1 transition-transform"
              style={{ color: 'rgb(var(--brand-accent-rgb, 156 90 50) / 0.9)' }}
            >
              View Details <ArrowRight className="w-3.5 h-3.5 md:w-4 md:h-4 ml-1" />
            </span>
          </div>
        </div>
      </Link>
    );
  };


  return (
    <>
      <CompactAppealingNavbar />
      
      {/* Hero Section - Premium Brown Theme */}
      <section 
        className="relative text-white overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 50%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)'
        }}
      >
        {/* Animated Blobs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div 
            className="absolute top-0 left-1/4 w-96 h-96 md:w-[500px] md:h-[500px] rounded-full blur-3xl animate-blob opacity-30" 
            style={{ background: 'radial-gradient(circle, rgb(var(--brand-tan-rgb, 227 186 143) / 0.4) 0%, rgb(var(--brand-tan-rgb, 227 186 143) / 0.1) 50%, transparent 100%)' }} 
          />
          <div 
            className="absolute bottom-0 right-1/4 w-96 h-96 md:w-[500px] md:h-[500px] rounded-full blur-3xl animate-blob animation-delay-2000 opacity-30" 
            style={{ background: 'radial-gradient(circle, rgb(var(--brand-accent-rgb, 156 90 50) / 0.35) 0%, rgb(var(--brand-accent-rgb, 156 90 50) / 0.1) 50%, transparent 100%)' }} 
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <div className="text-center">
            <div className="inline-flex items-center space-x-3 mb-6">
              <span className="text-4xl md:text-5xl">{country.flag}</span>
              <div className="h-10 md:h-12 w-px bg-white/30" />
              <div className="flex items-center space-x-2">
                <Camera className="w-5 h-5 md:w-6 md:h-6" />
                <span className="text-base md:text-lg font-medium">{country.name}</span>
              </div>
            </div>
            
            <h1 className="text-3xl md:text-5xl lg:text-6xl font-extrabold mb-4 md:mb-6 tracking-tight">
              Tours & Packages
            </h1>
            
            <p className="text-lg md:text-xl lg:text-2xl mb-6 md:mb-8 opacity-90 max-w-3xl mx-auto leading-relaxed">
              Discover {tours.length} amazing tours and travel packages in {country.name}, from cultural experiences to adventure journeys.
            </p>
            
            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 max-w-4xl mx-auto">
              <div 
                className="rounded-xl p-3 md:p-4 border backdrop-blur-sm"
                style={{
                  background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.15)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                }}
              >
                <div className="text-xl md:text-2xl font-bold">{tours.length}</div>
                <div className="text-xs md:text-sm opacity-90">Total Tours</div>
              </div>
              <div 
                className="rounded-xl p-3 md:p-4 border backdrop-blur-sm"
                style={{
                  background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.15)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                }}
              >
                <div className="text-xl md:text-2xl font-bold">
                  {tours.filter(t => t.settings?.featured).length}
                </div>
                <div className="text-xs md:text-sm opacity-90">Featured</div>
              </div>
              <div 
                className="rounded-xl p-3 md:p-4 border backdrop-blur-sm"
                style={{
                  background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.15)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                }}
              >
                <div className="text-xl md:text-2xl font-bold">
                  {[...new Set(tours.map(t => t.type))].length}
                </div>
                <div className="text-xs md:text-sm opacity-90">Categories</div>
              </div>
              <div 
                className="rounded-xl p-3 md:p-4 border backdrop-blur-sm"
                style={{
                  background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.15)',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                }}
              >
                <div className="text-xl md:text-2xl font-bold">
                  {tours.filter(t => t.analytics?.viewCount > 100).length}
                </div>
                <div className="text-xs md:text-sm opacity-90">Popular</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filters & Sorting */}
      <section 
        className="border-b"
        style={{
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.95) 100%)',
          borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <TourFilters countrySlug={country.slug} regions={safeRegions} />
        </div>
      </section>

      {/* Tours Grid */}
      <section 
        className="py-12 md:py-16"
        style={{
          background: 'linear-gradient(180deg, rgb(var(--brand-cream-rgb, 251 245 240) / 0.3) 0%, rgba(255, 255, 255, 1) 30%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.2) 70%, rgba(255, 255, 255, 1) 100%)'
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {paginatedTours.length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
              {paginatedTours.map((tour, index) => (
                <TourCard key={tour._id} tour={tour} index={index} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <div 
                className="w-20 h-20 md:w-24 md:h-24 mx-auto mb-6 rounded-full flex items-center justify-center"
                style={{ background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.1)' }}
              >
                <Camera className="w-10 h-10 md:w-12 md:h-12" style={{ color: 'rgb(var(--brand-accent-rgb, 156 90 50) / 0.5)' }} />
              </div>
              <h3 
                className="text-xl font-semibold mb-2"
                style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)' }}
              >
                No tours found
              </h3>
              <p className="mb-6" style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.7)' }}>
                No tours match your current filters. Try adjusting your search criteria.
              </p>
              <Link
                href={`/${country.slug}/tours`}
                className="inline-flex items-center px-6 py-3 font-semibold rounded-xl transition-all shadow-md border"
                style={{
                  background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                  color: 'white',
                  borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
                }}
              >
                <ArrowRight className="w-4 h-4 mr-2" />
                View All Tours
              </Link>
            </div>
          )}
        </div>

        {/* Pagination - Premium Design, SEO-friendly links */}
        {totalPages > 1 && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 flex flex-col items-center gap-4">
            <div 
              className="text-sm"
              style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}
            >
              Page {safePage} of {totalPages} — {totalToursCount} tours total
            </div>
            <nav
              className="inline-flex items-center gap-2 rounded-2xl px-2 py-1 shadow-md border"
              aria-label="Tours pagination"
              style={{
                background: 'rgba(255, 255, 255, 0.9)',
                borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
              }}
            >
              {/* Previous */}
              <Link
                href={safePage > 1 ? buildToursPageHref(safePage - 1) : '#'}
                aria-disabled={safePage === 1}
                className={`inline-flex items-center px-3 py-1.5 rounded-xl text-sm font-medium transition-colors ${
                  safePage === 1
                    ? 'cursor-default'
                    : 'cursor-pointer'
                }`}
                style={{
                  color: safePage === 1 ? 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)' : 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)',
                  ':hover': safePage === 1 ? {} : { background: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.1)' }
                }}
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
                        className="px-2 text-xs select-none"
                        aria-hidden="true"
                        style={{ color: 'rgb(var(--brand-accent-rgb, 156 90 50) / 0.5)' }}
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
                    href={buildToursPageHref(pageNumber)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-flex items-center justify-center w-8 h-8 rounded-xl text-sm font-semibold transition-all ${
                      isActive ? 'shadow-sm' : ''
                    }`}
                    style={isActive ? {
                      background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                      color: 'white'
                    } : {
                      color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)'
                    }}
                  >
                    {pageNumber}
                  </Link>
                );
              })}

              {/* Next */}
              <Link
                href={safePage < totalPages ? buildToursPageHref(safePage + 1) : '#'}
                aria-disabled={safePage === totalPages}
                className={`inline-flex items-center px-3 py-1.5 rounded-xl text-sm font-medium transition-colors ${
                  safePage === totalPages
                    ? 'cursor-default'
                    : 'cursor-pointer'
                }`}
                style={{
                  color: safePage === totalPages ? 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)' : 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)'
                }}
              >
                Next ›
              </Link>
            </nav>
          </div>
        )}
      </section>

      {/* Call to Action */}
      <section 
        className="py-12 md:py-16"
        style={{
          background: 'linear-gradient(135deg, rgb(var(--brand-cream-rgb, 251 245 240) / 0.5) 0%, rgba(255, 255, 255, 1) 50%, rgb(var(--brand-cream-rgb, 251 245 240) / 0.3) 100%)'
        }}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 
            className="text-2xl md:text-3xl font-bold mb-4"
            style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.95)' }}
          >
            Need Help Choosing?
          </h2>
          <p 
            className="text-lg md:text-xl mb-8"
            style={{ color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.8)' }}
          >
            Our travel experts can help you find the perfect tour or package for your preferences and interests.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href={`/${country.slug}/treks`}
              className="inline-flex items-center px-6 md:px-8 py-3 md:py-4 font-semibold rounded-xl transition-all shadow-md border"
              style={{
                background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)',
                color: 'white',
                borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.3)'
              }}
            >
              <MapPin className="w-5 h-5 mr-2" />
              Browse Treks
            </Link>
            <Link
              href={`/${country.slug}`}
              className="inline-flex items-center px-6 md:px-8 py-3 md:py-4 font-semibold rounded-xl transition-colors border shadow-sm"
              style={{
                background: 'white',
                color: 'rgb(var(--brand-ink-rgb, 59 36 22) / 0.9)',
                borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)'
              }}
            >
              <Globe className="w-5 h-5 mr-2" />
              Country Overview
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />

      {/* Structured Data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ItemList",
            "name": `${country.name} Tours & Packages`,
            "description": `Complete list of tours and travel packages in ${country.name}`,
            "url": `https://www.yatrahimalaya.com/${country.slug}/tours`,
            "numberOfItems": tours.length,
            "itemListElement": tours.map((tour, index) => ({
              "@type": "ListItem",
              "position": index + 1,
              "name": tour.title,
              "description": tour.description,
              "url": `https://www.yatrahimalaya.com/tours/${tour.slug}`,
              "image": tour.images?.[0]?.url || tour.heroImage?.url,
              "offers": tour.price?.amount ? {
                "@type": "Offer",
                "price": tour.price.amount,
                "priceCurrency": tour.price.currency || "USD"
              } : undefined
            }))
          })
        }}
      />
    </>
  );
}
