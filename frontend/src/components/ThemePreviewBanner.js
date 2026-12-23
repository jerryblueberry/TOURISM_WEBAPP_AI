'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { THEME_PREVIEW_COOKIE } from '@/lib/themePreview';


/**
 * Shown while an admin is trying a theme on the real website (started from Admin > Theme).
 * The preview lives in this browser's cookie only; visitors never see it and nothing is saved until the admin saves.
 */
export default function ThemePreviewBanner({ paletteName, fontName }) {
  const pathname = usePathname() || '';
  if (pathname.startsWith('/admin')) return null;

  const exit = () => {
    document.cookie = `${THEME_PREVIEW_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
    window.location.reload();
  };

  return (
    <div
      role="status"
      className="fixed bottom-4 left-1/2 z-[9999] flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl bg-[#111827] px-4 py-3 text-sm text-white shadow-2xl ring-1 ring-white/15"
      style={{ fontFamily: 'system-ui, sans-serif' }}
    >
      <p className="min-w-0">
        <span className="font-semibold">Theme preview</span>
        <span className="text-white/70">
          {' '}
          · {paletteName}, {fontName}. Visitors can&apos;t see this.
        </span>
      </p>
      <div className="flex shrink-0 items-center gap-2">
        <Link href="/admin/theme" className="rounded-lg bg-white px-3 py-1.5 font-semibold text-[#111827] hover:bg-white/90">
          Back to Theme
        </Link>
        <button type="button" onClick={exit} className="rounded-lg px-3 py-1.5 font-semibold text-white/90 ring-1 ring-white/30 hover:bg-white/10">
          Exit preview
        </button>
      </div>
    </div>
  );
}
