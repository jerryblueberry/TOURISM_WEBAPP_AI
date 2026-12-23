import Link from 'next/link';
import { Mountain, Home, ArrowLeft } from 'lucide-react';
import CompactAppealingNavbar from '@/app/components/CompactAppealingNavbar';
import Footer from '@/app/components/Footer';
import connectDB from '@/lib/mongodb';

export default async function NotFound({ params }) {
  const resolvedParams = await params;
  await connectDB();

  return (
    <>
      <CompactAppealingNavbar />
      
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 px-4 py-20">
        <div className="max-w-2xl w-full text-center">
          <div className="mb-8">
            <div className="w-32 h-32 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Mountain className="w-16 h-16 text-purple-600" />
            </div>
            <h1 className="text-5xl font-bold text-gray-900 mb-4">
              404
            </h1>
            <h2 className="text-2xl font-semibold text-gray-700 mb-4">
              Region Not Found
            </h2>
            <p className="text-gray-600 text-lg">
              The region "{resolvedParams?.region}" doesn't exist or has been moved.
            </p>
          </div>

          <div className="space-y-4">
            {resolvedParams?.country && (
              <Link
                href={`/${resolvedParams.country}`}
                className="inline-flex items-center gap-2 px-8 py-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                Back to {resolvedParams.country}
              </Link>
            )}
            
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-8 py-4 bg-white text-gray-700 font-semibold rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors ml-4"
            >
              <Home className="w-5 h-5" />
              Go Home
            </Link>
          </div>
        </div>
      </div>
      
      <Footer />
    </>
  );
}

