import { notFound } from 'next/navigation';
import Image from '@/components/SiteImage';
import Link from 'next/link';
import CompactAppealingNavbar from "@/app/components/CompactAppealingNavbar";
import Footer from "@/app/components/Footer";
import { apiGet, withMongoId, listFromResponse } from '@/lib/apiClient';

// Activity type metadata
const ACTIVITY_TYPES = {
  'trekking': {
    title: 'Trekking in Nepal',
    description: 'Explore the Himalayas on foot with our expertly guided trekking adventures',
    color: 'from-blue-600 to-cyan-600',
  },
  'expedition': {
    title: 'Himalayan Expeditions',
    description: 'Summit the world\'s highest peaks with professional support',
    color: 'from-red-600 to-orange-600',
  },
  'peak-climbing': {
    title: 'Peak Climbing',
    description: 'Challenge yourself with high-altitude peak climbing adventures',
    color: 'from-purple-600 to-pink-600',
  },
  'rafting': {
    title: 'Rafting in Nepal',
    description: 'Experience thrilling white water rafting on Nepal\'s pristine rivers',
    color: 'from-cyan-600 to-blue-600',
  },
  'tour': {
    title: 'Tours in Nepal',
    description: 'Discover Nepal\'s rich culture, heritage, and natural beauty',
    color: 'from-green-600 to-emerald-600',
  },
  'jungle-safari': {
    title: 'Jungle Safari in Nepal',
    description: 'Encounter wildlife in Nepal\'s stunning national parks',
    color: 'from-emerald-600 to-green-600',
  },
  'mountain-flight': {
    title: 'Mountain Flights in Nepal',
    description: 'Soar above the Himalayas for breathtaking aerial views',
    color: 'from-indigo-600 to-purple-600',
  },
  'bird-watching': {
    title: 'Bird Watching in Nepal',
    description: 'Explore Nepal\'s incredible avian diversity',
    color: 'from-yellow-600 to-orange-600',
  },
  'helicopter-tour': {
    title: 'Helicopter Tours',
    description: 'Luxury aerial tours to remote Himalayan destinations',
    color: 'from-gray-700 to-gray-900',
  },
  'cultural-tour': {
    title: 'Cultural Tours',
    description: 'Immerse yourself in Nepal\'s ancient traditions and heritage',
    color: 'from-orange-600 to-red-600',
  },
};

// Generate metadata
export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const activityType = ACTIVITY_TYPES[resolvedParams.type];
  
  if (!activityType) {
    return {
      title: 'Activity Not Found',
      description: 'The requested activity type could not be found.'
    };
  }
  
  return {
    title: `${activityType.title} | Yatra Himalaya`,
    description: activityType.description,
    openGraph: {
      title: activityType.title,
      description: activityType.description,
      type: 'website',
    },
  };
}

// Main page component
export default async function ActivityTypePage({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  
  const activityMeta = ACTIVITY_TYPES[resolvedParams.type];
  
  if (!activityMeta) {
    notFound();
  }
  
  // Fetch activities
  const page = parseInt(resolvedSearchParams.page) || 1;
  const difficulty = resolvedSearchParams.difficulty || '';
  const country = resolvedSearchParams.country || '';
  
  let activitiesData = { activities: [], filters: {}, pagination: {} };
  const limit = 12;

  try {
    const [listRes, filterRes] = await Promise.all([
      apiGet('/activities', {
        page,
        limit,
        q: resolvedParams.type,
      }),
      apiGet('/activities', { limit: 100 }),
    ]);

    let activities = withMongoId(listFromResponse(listRes)).filter((a) => {
      const type = a.activityType || a.type || '';
      if (String(type).toLowerCase() !== String(resolvedParams.type).toLowerCase()) return false;
      if (a.visible === false) return false;
      if (difficulty && String(a.difficulty || a.content?.difficulty || '').toLowerCase() !== difficulty.toLowerCase()) {
        return false;
      }
      if (country && String(a.country || a.countryName || '').toLowerCase() !== country.toLowerCase()) {
        return false;
      }
      return true;
    });

    // Prefer server pagination when the API already filtered; otherwise slice locally
    const total = Number(listRes.total) || activities.length;
    if (!(listRes.total != null && listRes.page != null)) {
      const start = (page - 1) * limit;
      activities = activities.slice(start, start + limit);
    }

    const allForFilters = withMongoId(listFromResponse(filterRes)).filter(
      (a) => String(a.activityType || a.type || '').toLowerCase() === String(resolvedParams.type).toLowerCase()
    );
    const difficulties = [...new Set(allForFilters.map((a) => a.difficulty || a.content?.difficulty).filter(Boolean))];
    const countries = [...new Set(allForFilters.map((a) => a.country || a.countryName).filter(Boolean))];

    activitiesData = {
      activities,
      filters: { difficulties, countries },
      pagination: {
        total,
        page,
        totalPages: Math.max(1, Math.ceil(total / limit)),
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1,
      },
    };
  } catch (error) {
    console.error('Error fetching activities:', error);
  }
  
  return (
    <>
      <CompactAppealingNavbar />
      
      {/* Hero Section */}
      <section className="relative min-h-[500px] overflow-hidden bg-gradient-to-br">
        <div className={`absolute inset-0 bg-gradient-to-br ${activityMeta.color}`} />
        <div className="absolute inset-0 opacity-20">
          <div className="absolute inset-0" style={{
            backgroundImage: 'url("data:image/svg+xml,%3Csvg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="none" fill-rule="evenodd"%3E%3Cg fill="%23ffffff" fill-opacity="0.4"%3E%3Cpath d="M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
          }} />
        </div>
        
        <div className="relative z-10 flex items-center justify-center min-h-[500px] py-20">
          <div className="text-center text-white max-w-4xl px-4">
            <h1 className="text-5xl md:text-6xl font-extrabold mb-6 tracking-tight">
              {activityMeta.title}
            </h1>
            <p className="text-xl md:text-2xl text-white/90 mb-10 leading-relaxed">
              {activityMeta.description}
            </p>
            <a
              href="#activities"
              className="inline-block px-8 py-4 bg-white text-gray-900 rounded-xl font-bold text-lg hover:bg-gray-100 transition-all shadow-2xl hover:scale-105"
            >
              Browse {activitiesData.pagination?.total || 0} Options
            </a>
          </div>
        </div>
      </section>

      {/* Activities Grid */}
      <section id="activities" className="py-16 bg-gradient-to-br from-slate-50 via-white to-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Filters */}
          {(activitiesData.filters?.difficulties?.length > 0 || activitiesData.filters?.countries?.length > 0) && (
            <div className="mb-8 flex flex-wrap items-center gap-4 p-4 bg-white rounded-xl shadow-sm">
              <span className="font-semibold text-gray-700">Filter:</span>
              
              {activitiesData.filters.difficulties?.length > 0 && (
                <select className="px-4 py-2 border border-gray-300 rounded-lg">
                  <option value="">All Difficulties</option>
                  {activitiesData.filters.difficulties.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              )}
              
              {activitiesData.filters.countries?.length > 0 && (
                <select className="px-4 py-2 border border-gray-300 rounded-lg">
                  <option value="">All Countries</option>
                  {activitiesData.filters.countries.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              )}
              
              <div className="ml-auto text-sm text-gray-600">
                {activitiesData.pagination?.total || 0} activities found
              </div>
            </div>
          )}
          
          {/* Activities List */}
          {activitiesData.activities && activitiesData.activities.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {activitiesData.activities.map((activity) => (
                  <Link
                    key={activity._id}
                    href={`/activities/${resolvedParams.type}/${activity.slug}`}
                    className="group bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 hover:-translate-y-2"
                  >
                    {activity.featuredImage && (
                      <div className="relative h-56 overflow-hidden">
                        <Image
                          src={activity.featuredImage}
                          alt={activity.title}
                          fill
                          className="object-cover group-hover:scale-110 transition-transform duration-300"
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        />
                        {activity.difficulty && (
                          <div className="absolute top-4 left-4 px-3 py-1 bg-blue-600 text-white text-xs font-bold rounded-full">
                            {activity.difficulty}
                          </div>
                        )}
                        {activity.pricing?.priceFrom && (
                          <div className="absolute top-4 right-4 px-3 py-1 bg-white/95 backdrop-blur-sm text-gray-900 text-xs font-bold rounded-full">
                            From ${activity.pricing.priceFrom}
                          </div>
                        )}
                      </div>
                    )}
                    
                    <div className="p-6">
                      <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
                        {activity.title}
                      </h3>
                      
                      <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                        <span>{activity.duration}</span>
                        {activity.region && <span>{activity.region}</span>}
                      </div>
                      
                      <p className="text-gray-600 text-sm line-clamp-3 mb-4">
                        {activity.shortDescription || activity.description}
                      </p>
                      
                      <button className="text-blue-600 font-semibold text-sm flex items-center gap-2 group-hover:gap-3 transition-all">
                        View Details
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>
                  </Link>
                ))}
              </div>
              
              {/* Pagination */}
              {activitiesData.pagination && activitiesData.pagination.totalPages > 1 && (
                <div className="mt-12 flex items-center justify-center gap-2">
                  {activitiesData.pagination.hasPrevPage && (
                    <Link
                      href={`?page=${activitiesData.pagination.page - 1}`}
                      className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Previous
                    </Link>
                  )}
                  
                  <span className="px-4 py-2 bg-blue-600 text-white rounded-lg">
                    Page {activitiesData.pagination.page} of {activitiesData.pagination.totalPages}
                  </span>
                  
                  {activitiesData.pagination.hasNextPage && (
                    <Link
                      href={`?page=${activitiesData.pagination.page + 1}`}
                      className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Next
                    </Link>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-16">
              <div className="text-6xl mb-4">🏔️</div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">No Activities Found</h3>
              <p className="text-gray-600 mb-6">
                No activities are currently available for this category.
              </p>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </>
  );
}

// Generate static params
export async function generateStaticParams() {
  return Object.keys(ACTIVITY_TYPES).map((type) => ({
    type
  }));
}

