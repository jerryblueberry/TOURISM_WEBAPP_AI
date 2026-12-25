"use client";

import { useEffect } from 'react';
import Link from 'next/link';

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error('Tour page error:', error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-[var(--yh-snow)] px-4 py-16">
      <div className="w-full max-w-md rounded-xl border border-[var(--yh-line)] bg-white p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--yh-copper-deep)]">Tours</p>
        <h1 className="yh-brand mt-3 text-3xl font-bold text-[var(--yh-ink)]">This tour could not load</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--yh-muted)]">Please try again, or browse the other tours.</p>
        <div className="mt-8 flex flex-col gap-3">
          <button type="button" onClick={reset} className="yh-cta-primary w-full">
            Try again
          </button>
          <Link
            href="/tours"
            className="inline-flex items-center justify-center rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] px-4 py-3 text-sm font-semibold text-[var(--yh-ink)]"
          >
            Browse tours
          </Link>
        </div>
      </div>
    </div>
  );
}
