import Link from 'next/link';
import { Camera, Home, ArrowLeft } from 'lucide-react';

export default function GalleryNotFound() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="mb-6">
          <div className="w-20 h-20 mx-auto mb-4 bg-white rounded-full flex items-center justify-center shadow-lg">
            <Camera className="w-10 h-10 text-slate-400" />
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-2">Gallery Not Found</h1>
          <p className="text-slate-600">
            The gallery you're looking for doesn't exist or has been removed.
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/gallery"
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold flex items-center justify-center gap-2 shadow-lg"
          >
            <ArrowLeft className="w-4 h-4" />
            Browse All Galleries
          </Link>
          <Link
            href="/"
            className="px-6 py-3 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors font-semibold flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" />
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}

