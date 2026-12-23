'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Globe, MapPin, Mountain, Package, MessageSquare, Image as ImageIcon, Plus } from 'lucide-react';
import { PageHeader, Surface, Skeleton } from '@/components/admin/ui';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    countries: 0,
    regions: 0,
    treks: 0,
    tours: 0,
    inquiries: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [c, r, t, tours, inq] = await Promise.all([
          fetch('/api/countries?admin=true&limit=1', { credentials: 'include' }).then((x) => x.json()),
          fetch('/api/regions?admin=true&limit=1', { credentials: 'include' }).then((x) => x.json()),
          fetch('/api/treks?admin=true&limit=1', { credentials: 'include' }).then((x) => x.json()),
          fetch('/api/tours?admin=true&limit=1', { credentials: 'include' }).then((x) => x.json()),
          fetch('/api/inquiries', { credentials: 'include' }).then((x) => x.json()).catch(() => ({ items: [] })),
        ]);
        setStats({
          countries: c.total ?? c.items?.length ?? 0,
          regions: r.total ?? r.items?.length ?? 0,
          treks: t.total ?? t.items?.length ?? 0,
          tours: tours.total ?? tours.items?.length ?? 0,
          inquiries: (inq.items || []).filter((i) => i.status === 'NEW').length,
        });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const shortcuts = [
    { href: '/admin/treks/new', label: 'New trek', icon: Plus },
    { href: '/admin/inquiries', label: 'Inquiries', icon: MessageSquare, badge: stats.inquiries },
    { href: '/admin/media', label: 'Media', icon: ImageIcon },
    { href: '/admin/treks', label: 'All treks', icon: Mountain },
  ];

  const catalogs = [
    { href: '/admin/countries', label: 'Countries', count: stats.countries, icon: Globe },
    { href: '/admin/regions', label: 'Regions', count: stats.regions, icon: MapPin },
    { href: '/admin/treks', label: 'Treks', count: stats.treks, icon: Mountain },
    { href: '/admin/tours', label: 'Tours', count: stats.tours, icon: Package },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Dashboard"
        description="Run content, media, and traveler inquiries from one place."
        actions={
          <Link href="/" className="admin-btn admin-btn-secondary" target="_blank">
            View site
          </Link>
        }
      />

      <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {shortcuts.map((s) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.href}
              href={s.href}
              className="admin-surface flex items-center gap-3 p-4 transition-colors hover:border-[color:var(--admin-accent)]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-[var(--admin-radius)] bg-[color:var(--admin-accent-subtle)] text-[color:var(--admin-accent)]">
                <Icon className="h-5 w-5" />
              </span>
              <span className="font-semibold">{s.label}</span>
              {s.badge > 0 && (
                <span className="ml-auto rounded-full bg-[color:var(--admin-accent)] px-2 py-0.5 text-xs font-bold text-white">
                  {s.badge}
                </span>
              )}
            </Link>
          );
        })}
      </div>

      <h2 className="mb-3 font-semibold" style={{ fontSize: 'var(--admin-text-lg)' }}>
        Catalog
      </h2>
      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {catalogs.map((c) => {
            const Icon = c.icon;
            return (
              <Link key={c.href} href={c.href}>
                <Surface className="h-full transition-colors hover:border-[color:var(--admin-accent)]">
                  <div className="flex items-start justify-between">
                    <Icon className="h-5 w-5 text-[color:var(--admin-fg-muted)]" />
                    <span
                      className="font-semibold tabular-nums text-[color:var(--admin-fg)]"
                      style={{ fontSize: 'var(--admin-text-2xl)' }}
                    >
                      {c.count}
                    </span>
                  </div>
                  <p className="mt-3 font-semibold">{c.label}</p>
                </Surface>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
