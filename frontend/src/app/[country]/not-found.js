import Link from 'next/link';
import { MapPin, Home, Search } from 'lucide-react';
import CompactAppealingNavbar from '@/app/components/CompactAppealingNavbar';
import Footer from '@/app/components/Footer';
import connectDB from '@/lib/mongodb';
import Country from '@/models/Country';

export default async function NotFound() {
  await connectDB();
  
  // Get featured countries for suggestions
  const featuredCountries = await Country.find({ visible: true, featured: true })
    .select('name slug flag image')
    .limit(4)
    .lean();

  return (
    <>
      <CompactAppealingNavbar />
      
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 px-4 py-20">
        <div className="max-w-2xl w-full text-center">
          <div className="mb-8">
            <div className="w-32 h-32 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <MapPin className="w-16 h-16 text-blue-600" />
            </div>
            <h1 className="text-5xl font-bold text-gray-900 mb-4">
              404
            </h1>
            <h2 className="text-2xl font-semibold text-gray-700 mb-4">
              Destination Not Found
            </h2>
            <p className="text-gray-600 text-lg">
              The destination you're looking for doesn't exist or has been moved.
            </p>
          </div>

          <div className="space-y-4 mb-12">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-8 py-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Home className="w-5 h-5" />
              Go to Homepage
            </Link>
            
            <Link
              href="/#destinations"
              className="inline-flex items-center gap-2 px-8 py-4 bg-white text-gray-700 font-semibold rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors ml-4"
            >
              <Search className="w-5 h-5" />
              Browse Destinations
            </Link>
          </div>

          {featuredCountries.length > 0 && (
            <div className="mt-12">
              <h3 className="text-xl font-semibold text-gray-900 mb-6">
                Popular Destinations
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {featuredCountries.map((country) => (
                  <Link
                    key={country._id}
                    href={`/${country.slug}`}
                    className="group bg-white rounded-xl shadow-sm border border-gray-200 p-4 hover:shadow-md transition-all hover:-translate-y-1"
                  >
                    <div className="text-4xl mb-2">{country.flag || '🏔️'}</div>
                    <div className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                      {country.name}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      
      <Footer />
    </>
  );
}

