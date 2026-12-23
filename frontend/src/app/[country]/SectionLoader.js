"use client";
import { useEffect, useRef } from 'react';

/** Holds a section's place and asks for its content shortly before it scrolls into view. */
export default function SectionLoader({ onNear, failed, loadingLabel, retryLabel }) {
  const box = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        onNear();
      },
      { rootMargin: '900px 0px' }
    );
    observer.observe(box.current);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per section; a failure is retried with the button
  }, []);

  return (
    <div ref={box} role="status" className="flex min-h-[28rem] flex-col items-center justify-center gap-4">
      {failed ? (
        <button
          type="button"
          onClick={onNear}
          className="rounded-lg border border-[var(--yh-copper)] px-5 py-2.5 text-sm font-semibold text-[var(--yh-copper-deep)]"
        >
          {retryLabel}
        </button>
      ) : (
        <>
          <span className="h-9 w-9 animate-spin rounded-full border-[3px] border-[var(--yh-line)] border-t-[var(--yh-copper)] motion-reduce:animate-none" />
          <span className="sr-only">{loadingLabel}</span>
        </>
      )}
    </div>
  );
}
