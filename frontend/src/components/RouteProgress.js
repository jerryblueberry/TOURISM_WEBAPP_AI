'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

/**
 * Thin top progress bar for every route change (public + admin).
 * - Starts instantly on internal link click (before the server responds)
 * - Trickles toward 90% while the next route loads
 * - Completes when pathname / search params change
 * No dependencies, no layout shift.
 */
export default function RouteProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const trickle = useRef(null);
  const hideTimer = useRef(null);
  const safety = useRef(null);

  function stopTimers() {
    clearInterval(trickle.current);
    clearTimeout(hideTimer.current);
    clearTimeout(safety.current);
  }

  function start() {
    stopTimers();
    setVisible(true);
    setProgress(8);
    trickle.current = setInterval(() => {
      setProgress((p) => (p < 90 ? p + (90 - p) * 0.12 : p));
    }, 200);
    // Never leave the bar stuck (e.g. navigation cancelled / same-URL click)
    safety.current = setTimeout(done, 15000);
  }

  function done() {
    stopTimers();
    setProgress(100);
    hideTimer.current = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 250);
  }

  // Route committed -> finish
  useEffect(() => {
    done();
    return stopTimers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams]);

  // Route requested -> start
  useEffect(() => {
    function onClick(e) {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
      if (!a) return;
      if (a.target && a.target !== '_self') return;
      if (a.hasAttribute('download')) return;
      let url;
      try {
        url = new URL(a.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      // Same page (hash jump / identical URL) never triggers a route change
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      start();
    }
    window.addEventListener('click', onClick, true);
    window.addEventListener('popstate', start);
    return () => {
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', start);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!visible) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[10000] h-[3px]"
      role="progressbar"
      aria-label="Page loading"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress)}
    >
      <div
        className="h-full bg-[#B85C38] shadow-[0_0_8px_rgba(184,92,56,0.6)]"
        style={{
          width: `${progress}%`,
          transition: progress === 100 ? 'width 150ms ease-out' : 'width 200ms ease-out',
        }}
      />
    </div>
  );
}
