'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FileText, Route, SlidersHorizontal } from 'lucide-react';

const TABS = [
  { id: 'core', label: 'Core details', href: (id) => `/admin/treks/${id}/edit`, icon: FileText },
  { id: 'itinerary', label: 'Itinerary', href: (id) => `/admin/treks/${id}/itinerary`, icon: Route },
  { id: 'details', label: 'More details', href: (id) => `/admin/treks/${id}/details`, icon: SlidersHorizontal },
];

/** The Core details / Itinerary / More details switcher shared by every trek page. `dirty` asks before leaving unsaved work. */
export function TrekWorkspaceNav({ trekId, active, dayCount, dirty = false }) {
  const pathname = usePathname();
  const current =
    active ||
    (pathname?.includes('/itinerary') ? 'itinerary' : pathname?.includes('/details') ? 'details' : 'core');
  return (
    <nav
      aria-label="Trek sections"
      className="mb-4 grid grid-cols-3 gap-1 rounded-[var(--admin-radius-lg)] border border-[color:var(--admin-border)] bg-[color:var(--admin-bg-elevated)] p-1 sm:flex"
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const selected = current === tab.id;
        return (
          <Link
            key={tab.id}
            href={tab.href(trekId)}
            aria-current={selected ? 'page' : undefined}
            onClick={(e) => {
              if (!selected && dirty && !window.confirm('You have unsaved changes. Leave without saving?')) e.preventDefault();
            }}
            className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--admin-radius)] px-1 py-2 font-semibold sm:gap-2 sm:px-3 transition-colors ${
              selected
                ? 'bg-[color:var(--admin-accent)] text-white'
                : 'text-[color:var(--admin-fg-secondary)] hover:bg-[color:var(--admin-bg-muted)] hover:text-[color:var(--admin-fg)]'
            }`}
            style={{ fontSize: 'var(--admin-text-sm)' }}
          >
            <Icon className="hidden h-4 w-4 sm:block" aria-hidden />
            {tab.label}
            {tab.id === 'itinerary' && typeof dayCount === 'number' && (
              <span
                className={`rounded-full px-1.5 py-0.5 tabular-nums ${selected ? 'bg-white/20' : 'bg-[color:var(--admin-bg-muted)]'}`}
                style={{ fontSize: 'var(--admin-text-xs)' }}
              >
                {dayCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
