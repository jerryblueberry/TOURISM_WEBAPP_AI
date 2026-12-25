'use client';

import { usePathname } from 'next/navigation';
import CompactAppealingNavbar from './CompactAppealingNavbar';

/**
 * Keeps the public navbar mounted while a page or its loading screen is swapped in.
 * Admin routes use their own shell, so the public navbar stays off those pages.
 */
export default function PublicChrome({ children }) {
  const pathname = usePathname() || '';
  if (pathname.startsWith('/admin')) return children;
  return (
    <>
      <CompactAppealingNavbar />
      {children}
    </>
  );
}
