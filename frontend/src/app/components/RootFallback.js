'use client';

import { usePathname } from 'next/navigation';
import { LanguageProvider } from '../contexts/LanguageContext';
import { NavigationProvider } from '../contexts/NavigationContext';
import PublicChrome from './PublicChrome';
import PublicPageLoader, { PageSpinner } from './PublicPageLoader';

/** Shown immediately while the root layout finishes reading language, theme, and footer data. */
export default function RootFallback() {
  const pathname = usePathname() || '';

  if (pathname.startsWith('/admin')) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f1ea]" role="status" aria-live="polite" aria-busy="true">
        <PageSpinner />
        <span className="sr-only">Loading</span>
      </div>
    );
  }

  return (
    <LanguageProvider initialLanguage="en">
      <NavigationProvider>
        <PublicChrome>
          <PublicPageLoader />
        </PublicChrome>
      </NavigationProvider>
    </LanguageProvider>
  );
}
