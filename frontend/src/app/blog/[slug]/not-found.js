import Link from 'next/link';
import { Newspaper, Home, ArrowLeft } from 'lucide-react';

export default function BlogNotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#fbf5f0] px-4">
      <div className="w-full max-w-md text-center">
        <Newspaper className="mx-auto mb-4 h-16 w-16 text-gray-400" aria-hidden />
        <h1 className="mb-2 text-2xl font-bold text-gray-900">Article not found</h1>
        <p className="text-gray-600">This article doesn&apos;t exist, was unpublished, or has moved.</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/blog" className="flex items-center justify-center gap-2 rounded-lg bg-amber-800 px-6 py-3 font-medium text-white transition-colors hover:bg-amber-900">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Browse all articles
          </Link>
          <Link href="/" className="flex items-center justify-center gap-2 rounded-lg bg-gray-200 px-6 py-3 font-medium text-gray-700 transition-colors hover:bg-gray-300">
            <Home className="h-4 w-4" aria-hidden />
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
