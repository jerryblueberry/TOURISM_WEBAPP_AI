import Link from 'next/link';
import { generateMetadata } from '@/lib/seo';

export const metadata = generateMetadata({
  title: 'Page Not Found - 404 | Yatra Himalaya',
  description: 'The page you are looking for does not exist. Explore our amazing trekking adventures in Nepal, Bhutan, and Tibet. Find the perfect Himalayan trekking experience with Yatra Himalaya.',
  keywords: ['404', 'page not found', 'trekking nepal', 'himalaya trekking'],
  url: '/404',
  noindex: true, // Don't index 404 pages
});

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center px-4">
      <div className="max-w-2xl mx-auto text-center">
        {/* 404 Number */}
        <div className="mb-8">
          <h1 className="text-9xl sm:text-[12rem] font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 animate-pulse">
            404
          </h1>
        </div>

        {/* Error Message */}
        <div className="mb-8">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
            Page Not Found
          </h2>
          <p className="text-lg sm:text-xl text-gray-300 mb-2">
            Oops! The page you're looking for doesn't exist.
          </p>
          <p className="text-base sm:text-lg text-gray-400">
            It might have been moved, deleted, or the URL might be incorrect.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link
            href="/"
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors duration-200 shadow-lg hover:shadow-xl"
          >
            Go to Homepage
          </Link>
          <Link
            href="/treks"
            className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-lg border border-white/20 transition-colors duration-200 backdrop-blur-sm"
          >
            Explore Treks
          </Link>
          <Link
            href="/regions"
            className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-lg border border-white/20 transition-colors duration-200 backdrop-blur-sm"
          >
            Browse Regions
          </Link>
        </div>

        {/* Popular Links */}
        <div className="mt-12 pt-8 border-t border-white/10">
          <p className="text-gray-400 mb-4">Popular Pages:</p>
          <div className="flex flex-wrap justify-center gap-4 text-sm">
            <Link href="/" className="text-blue-400 hover:text-blue-300 transition-colors">
              Home
            </Link>
            <Link href="/treks" className="text-blue-400 hover:text-blue-300 transition-colors">
              All Treks
            </Link>
            <Link href="/regions" className="text-blue-400 hover:text-blue-300 transition-colors">
              Regions
            </Link>
            <Link href="/gallery" className="text-blue-400 hover:text-blue-300 transition-colors">
              Gallery
            </Link>
            <Link href="/travel-styles" className="text-blue-400 hover:text-blue-300 transition-colors">
              Travel Styles
            </Link>
            <Link href="/contact" className="text-blue-400 hover:text-blue-300 transition-colors">
              Contact
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

