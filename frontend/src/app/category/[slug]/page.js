import { notFound } from 'next/navigation';
import dynamic from 'next/dynamic';
import connectDB from '@/lib/mongodb';
import Category from '@/models/Category';
import Country from '@/models/Country';
import Region from '@/models/Region';
import Trek from '@/models/Trek';
import CompactAppealingNavbar from "@/app/components/CompactAppealingNavbar";
import Link from 'next/link';
import Image from '@/components/SiteImage';
import { serializeForClient, serializeBatch } from '@/lib/serialization';
import { cachedQuery, CACHE_CONFIG as CACHE } from '@/lib/cache';

// ISR: Revalidate every hour for fresh content
export const revalidate = 3600;

// Lazy load Footer for better performance
const Footer = dynamic(() => import("@/app/components/Footer"), {
  ssr: true,
  loading: () => null,
});

// Generate metadata with caching
export async function generateMetadata({ params }) {
  try {
    await connectDB();
    const resolvedParams = await params;
    
    const category = await cachedQuery(
      async () => {
        return await Category.findOne({ slug: resolvedParams.slug }).lean();
      },
      `category-metadata-${resolvedParams.slug}`,
      {
        revalidate: CACHE.MEDIUM.revalidate,
        tags: ['categories', `category-${resolvedParams.slug}`]
      }
    );
    
    if (!category) {
      return {
        title: 'Category Not Found',
        description: 'The requested category could not be found.'
      };
    }
    
    return {
      title: category.meta?.seoTitle || `${category.title} | Yatra Himalaya`,
      description: category.meta?.seoDescription || category.description || `Explore ${category.title}`,
      keywords: category.meta?.keywords || [category.name],
      openGraph: {
        title: category.title,
        description: category.description,
        images: [category.meta?.ogImage || category.image || '/default-og.jpg'],
        type: 'website',
      },
    };
  } catch (error) {
    console.error('Error generating metadata:', error);
    return { title: 'Yatra Himalaya' };
  }
}

// Main page component - Optimized with parallel queries and caching
export default async function CategoryPage({ params }) {
  try {
    await connectDB();
    
    const resolvedParams = await params;
    
    // Fetch category with caching
    const category = await cachedQuery(
      async () => {
        return await Category.findOne({ 
          slug: resolvedParams.slug,
          visible: true 
        }).lean();
      },
      `category-${resolvedParams.slug}`,
      {
        revalidate: CACHE.MEDIUM.revalidate,
        tags: ['categories', `category-${resolvedParams.slug}`]
      }
    );
    
    if (!category) {
      notFound();
    }
    
    // Non-blocking view count update (fire and forget)
    Category.findByIdAndUpdate(category._id, {
      $inc: { viewCount: 1 }
    }).catch(err => console.error('View count update error:', err));
    
    // OPTIMIZED: Fetch all data in parallel for better performance
    const [subcategories, countries, regions, treks] = await Promise.all([
      // Fetch subcategories
      category._id ? Category.find({
        parentCategory: category._id,
        visible: true,
        status: 'published'
      })
        .select('_id title slug name description image menuOrder')
        .sort({ menuOrder: 1, name: 1 })
        .lean() : Promise.resolve([]),
      
      // Fetch countries
      category.countries?.length > 0
        ? Country.find({ 
            _id: { $in: category.countries }, 
            visible: true 
          })
            .select('_id name slug flag image description order')
            .sort({ order: 1 })
            .lean()
        : Promise.resolve([]),
      
      // Fetch regions
      category.regions?.length > 0
        ? Region.find({ 
            _id: { $in: category.regions }, 
            visible: true 
          })
            .select('_id name slug image description country order totalTreks')
            .sort({ order: 1 })
            .lean()
        : Promise.resolve([]),
      
      // Fetch treks
      category.treks?.length > 0
        ? Trek.find({ 
            _id: { $in: category.treks }, 
            visible: true,
            status: 'active'
          })
            .select('_id title slug featuredImage description difficulty duration pricing.priceFrom country region')
            .sort({ featured: -1, order: 1 })
            .lean()
        : Promise.resolve([])
    ]);
    
    // Serialize data efficiently
    const serialized = {
      category: serializeForClient(category),
      subcategories: serializeBatch(subcategories),
      countries: serializeBatch(countries),
      regions: serializeBatch(regions),
      treks: serializeBatch(treks)
    };
    
    return (
      <>
        <CompactAppealingNavbar />
        
        {/* Hero Section */}
        <section className="relative h-[400px] overflow-hidden">
          {category.coverImage || category.image ? (
            <div className="absolute inset-0">
              <Image
                src={category.coverImage || category.image}
                alt={category.title}
                fill
                className="object-cover"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
            </div>
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-blue-600 to-indigo-700" />
          )}
          
          <div className="relative z-10 flex items-center justify-center h-full">
            <div className="text-center text-white max-w-4xl px-4">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-full text-sm mb-4">
                <span className="capitalize">{category.type?.replace('-', ' ')}</span>
              </div>
              <h1 className="text-4xl md:text-6xl font-extrabold mb-4">
                {category.title}
              </h1>
              {category.description && (
                <p className="text-lg md:text-xl text-gray-100 max-w-2xl mx-auto">
                  {category.description}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {/* Introduction */}
          {category.content?.introduction && (
            <div className="mb-12 prose prose-lg max-w-none">
              <p className="text-gray-700 leading-relaxed text-lg">
                {category.content.introduction}
              </p>
            </div>
          )}

          {/* Subcategories */}
          {serialized.subcategories.length > 0 && (
            <section className="mb-16">
              <h2 className="text-3xl font-bold text-gray-900 mb-8">Explore by Category</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {serialized.subcategories.map((subcat) => (
                  <Link
                    key={subcat._id}
                    href={`/category/${subcat.slug}`}
                    className="group bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 hover:-translate-y-1"
                  >
                    {subcat.image && (
                      <div className="relative h-48 overflow-hidden">
                        <Image
                          src={subcat.image}
                          alt={subcat.title}
                          fill
                          className="object-cover group-hover:scale-110 transition-transform duration-300"
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          loading="lazy"
                        />
                      </div>
                    )}
                    <div className="p-6">
                      <h3 className="text-xl font-bold text-gray-900 mb-2">{subcat.title}</h3>
                      <p className="text-gray-600 text-sm line-clamp-2">{subcat.description}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Countries */}
          {serialized.countries.length > 0 && (
            <section className="mb-16">
              <h2 className="text-3xl font-bold text-gray-900 mb-8">Destinations</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {serialized.countries.map((country) => (
                  <Link
                    key={country._id}
                    href={`/${country.slug}`}
                    className="group bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300 hover:-translate-y-1"
                  >
                    {country.image && (
                      <div className="relative h-48 overflow-hidden">
                        <Image
                          src={country.image}
                          alt={country.name}
                          fill
                          className="object-cover group-hover:scale-110 transition-transform duration-300"
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          loading="lazy"
                        />
                      </div>
                    )}
                    <div className="p-6">
                      <h3 className="text-xl font-bold text-gray-900 mb-2 flex items-center gap-2">
                        <span>{country.flag}</span>
                        {country.name}
                      </h3>
                      <p className="text-gray-600 text-sm line-clamp-2">{country.description}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Regions */}
          {serialized.regions.length > 0 && (
            <section className="mb-16">
              <h2 className="text-3xl font-bold text-gray-900 mb-8">Regions</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {serialized.regions.map((region) => (
                  <Link
                    key={region._id}
                    href={`/${region.country}/${region.slug}`}
                    className="group bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300"
                  >
                    {region.image && (
                      <div className="relative h-48 overflow-hidden">
                        <Image
                          src={region.image}
                          alt={region.name}
                          fill
                          className="object-cover group-hover:scale-110 transition-transform duration-300"
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          loading="lazy"
                        />
                      </div>
                    )}
                    <div className="p-6">
                      <h3 className="text-xl font-bold text-gray-900 mb-2">{region.name}</h3>
                      <p className="text-gray-600 text-sm line-clamp-2">{region.description}</p>
                      {region.totalTreks > 0 && (
                        <span className="inline-block mt-2 text-xs text-blue-600 font-semibold">
                          {region.totalTreks} Treks
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Treks */}
          {serialized.treks.length > 0 && (
            <section className="mb-16">
              <h2 className="text-3xl font-bold text-gray-900 mb-8">Featured Treks</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {serialized.treks.map((trek) => (
                  <Link
                    key={trek._id}
                    href={`/${trek.country}/${trek.region}/${trek.slug}`}
                    className="group bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-300"
                  >
                    {trek.featuredImage && (
                      <div className="relative h-48 overflow-hidden">
                        <Image
                          src={trek.featuredImage}
                          alt={trek.title}
                          fill
                          className="object-cover group-hover:scale-110 transition-transform duration-300"
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          loading="lazy"
                        />
                        {trek.difficulty && (
                          <div className="absolute top-4 left-4 px-3 py-1 bg-blue-600 text-white text-xs font-bold rounded-full">
                            {trek.difficulty}
                          </div>
                        )}
                      </div>
                    )}
                    <div className="p-6">
                      <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2">{trek.title}</h3>
                      <p className="text-gray-600 text-sm line-clamp-2 mb-4">{trek.description}</p>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">{trek.duration} days</span>
                        {trek.pricing?.priceFrom && (
                          <span className="text-blue-600 font-bold">From ${trek.pricing.priceFrom}</span>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Practical Info */}
          {category.content?.practicalInfo && category.content.practicalInfo.length > 0 && (
            <section className="mb-16">
              <h2 className="text-3xl font-bold text-gray-900 mb-8">Practical Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {category.content.practicalInfo.map((info, index) => (
                  <div key={index} className="bg-white rounded-lg shadow-md p-6 hover:shadow-xl transition-shadow">
                    <h3 className="text-lg font-bold text-gray-900 mb-3">{info.title}</h3>
                    <p className="text-gray-600 text-sm leading-relaxed">{info.content}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <Footer />
      </>
    );
  } catch (error) {
    console.error('Error rendering category page:', error);
    notFound();
  }
}

