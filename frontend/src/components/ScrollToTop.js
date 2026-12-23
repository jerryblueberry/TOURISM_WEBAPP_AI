'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Opens every public page at the top.
 *
 * Next.js decides whether to scroll while the short loading.js skeleton is on screen,
 * sees it is already in view and does nothing; the browser then returns to the previous
 * page's offset once the full-height page renders. Resetting on commit avoids that.
 *
 * Left alone on purpose: back/forward (the browser restores the old position),
 * #section links, query-only changes (filters use scroll={false}) and the admin.
 */
export default function ScrollToTop() {
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  const historyPath = useRef(null);

  useEffect(() => {
    const onPopState = () => {
      historyPath.current = window.location.pathname;
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useIsomorphicLayoutEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;

    const viaHistory = historyPath.current === pathname;
    historyPath.current = null;
    if (viaHistory || window.location.hash || pathname.startsWith('/admin')) return;

    // 'instant' overrides the site-wide smooth scrolling
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
}
