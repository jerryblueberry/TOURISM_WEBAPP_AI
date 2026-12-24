import Link from 'next/link';
import { cookies } from 'next/headers';
import { Globe, MapPin, Mountain, Package, MessageSquare, Image as ImageIcon, Plus } from 'lucide-react';
import { PageHeader, Surface } from '@/components/admin/ui';
import { apiGet } from '@/lib/apiClient';

export const metadata = { title: 'Dashboard' };

const EMPTY = { countries: null, regions: null, treks: null, tours: null, inquiries: null };

/** One small request for every number on the page. The counts are never kept, so they match the latest edits. */
async function loadStats() {
  const token = (await cookies()).get('admin_token')?.value;
  if (!token) return EMPTY;
  try {
    const data = await apiGet('/admin/dashboard', undefined, {
      headers: { Cookie: `admin_token=${token}`, Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    return { ...EMPTY, ...data };
  } catch (error) {
    console.error('Dashboard counts failed:', error.message);
    return EMPTY;
  }
}

const show = (n) => (typeof n === 'number' ? n : '–');

export default async function AdminDashboard() {
  const stats = await loadStats();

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
                    {show(c.count)}
                  </span>
                </div>
                <p className="mt-3 font-semibold">{c.label}</p>
              </Surface>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
