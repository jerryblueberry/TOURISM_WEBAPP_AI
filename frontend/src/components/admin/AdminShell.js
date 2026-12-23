'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Home,
  Mountain,
  MessageSquare,
  Image as ImageIcon,
  Globe,
  MapPin,
  Package,
  Menu,
  X,
  LogOut,
  Palette,
  BookOpen,
  CheckSquare,
  Images,
  Newspaper,
  LayoutList,
  Paintbrush,
  Bot,
  CalendarClock,
  Shirt,
  Mail,
  ExternalLink,
} from 'lucide-react';
import useAdminData from '@/hooks/useAdminData';

const LOGO_URL = 'https://res.cloudinary.com/dgsphdhns/image/upload/w_96,h_96,c_fill,q_auto,f_auto/v1755618092/download_x4xbxz.jpg';

/**
 * Sidebar structure. Keep groups short; put what staff open daily at the top.
 * `badgeKey` shows a count pill (see `badges` below).
 */
const NAV_GROUPS = [
  {
    label: null,
    items: [{ href: '/admin', label: 'Dashboard', icon: Home, exact: true }],
  },
  {
    label: 'Inbox & bookings',
    items: [
      { href: '/admin/messages', label: 'Messages', icon: Mail, badgeKey: 'unreadMessages' },
      { href: '/admin/inquiries', label: 'Inquiries', icon: MessageSquare },
      { href: '/admin/appointments', label: 'Appointments', icon: CalendarClock },
      { href: '/admin/rentals', label: 'Rental requests', icon: Package },
    ],
  },
  {
    label: 'Content',
    items: [
      { href: '/admin/treks', label: 'Treks', icon: Mountain },
      { href: '/admin/countries', label: 'Countries', icon: Globe },
      { href: '/admin/regions', label: 'Regions', icon: MapPin },
      { href: '/admin/tours', label: 'Tours', icon: Package },
      { href: '/admin/travel-info', label: 'Travel info', icon: BookOpen },
      { href: '/admin/styles', label: 'Styles', icon: Paintbrush },
      { href: '/admin/gear', label: 'Gear catalog', icon: Shirt },
      { href: '/admin/blog', label: 'Blog', icon: Newspaper },
    ],
  },
  {
    label: 'Media',
    items: [
      { href: '/admin/gallery', label: 'Gallery', icon: Images },
      { href: '/admin/media', label: 'Media library', icon: ImageIcon },
    ],
  },
  {
    label: 'Site & tools',
    items: [
      { href: '/admin/menu', label: 'Menu', icon: LayoutList },
      { href: '/admin/theme', label: 'Theme', icon: Palette },
      { href: '/admin/chatbot', label: 'Chatbot', icon: Bot },
      { href: '/admin/seo-checklist', label: 'SEO checklist', icon: CheckSquare },
    ],
  },
];

function isActive(pathname, item) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function Brand() {
  return (
    <Link href="/admin" className="flex items-center gap-3 rounded-lg outline-offset-4">
      <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-white ring-2 ring-[color:var(--admin-bg-sidebar-active)]">
        <Image src={LOGO_URL} alt="" fill sizes="40px" className="object-cover" priority />
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block truncate font-semibold text-[color:var(--admin-fg-on-dark)]" style={{ fontSize: 'var(--admin-text-md)' }}>
          Yatra Himalaya
        </span>
        <span className="block text-[color:var(--admin-fg-on-dark-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
          Admin console
        </span>
      </span>
    </Link>
  );
}

export default function AdminShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [admin, setAdmin] = useState(null);
  const authPages = pathname === '/admin/login' || pathname === '/admin/signup';

  // Unread contact messages -> sidebar badge (cached; refreshed every minute and on focus)
  const { data: unread } = useAdminData(authPages ? null : '/api/contact/admin/unread-count', {
    refreshInterval: 60_000,
    revalidateOnFocus: true,
  });
  const badges = { unreadMessages: unread?.count || 0 };

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Lock page scroll while the mobile drawer is open
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setAdmin(d.admin);
      })
      .catch(() => {});
  }, []);

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    router.push('/admin/login');
    router.refresh();
  }

  if (authPages) return children;

  const initial = (admin?.name || admin?.email || 'S').trim().charAt(0).toUpperCase();

  return (
    <div className="admin-root min-h-screen">
      {/* Mobile top bar */}
      <div
        className="sticky top-0 z-40 flex items-center justify-between bg-[color:var(--admin-bg-sidebar)] px-3 text-[color:var(--admin-fg-on-dark)] lg:hidden"
        style={{ height: 'var(--admin-topbar-h)' }}
      >
        <button
          type="button"
          className="rounded-lg p-2 hover:bg-[color:var(--admin-bg-sidebar-hover)]"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="admin-sidebar"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <span className="font-semibold tracking-tight">Yatra Himalaya Admin</span>
        <span className="relative h-8 w-8 overflow-hidden rounded-full ring-2 ring-[color:var(--admin-bg-sidebar-active)]">
          <Image src={LOGO_URL} alt="" fill sizes="32px" className="object-cover" />
        </span>
      </div>

      {/* Backdrop */}
      {open && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-[#2f1f14]/60 lg:hidden"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="lg:flex">
        <aside
          id="admin-sidebar"
          className={`fixed inset-y-0 left-0 z-50 flex w-[var(--admin-sidebar-w)] flex-col bg-[color:var(--admin-bg-sidebar)] text-[color:var(--admin-fg-on-dark)] transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
            open ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="border-b border-[color:var(--admin-sidebar-border)] px-4 py-4">
            <Brand />
          </div>

          <nav className="admin-scroll-dark flex-1 overflow-y-auto px-3 py-4" aria-label="Admin">
            {NAV_GROUPS.map((group, gi) => (
              <div key={group.label || gi} className={gi > 0 ? 'mt-5' : ''}>
                {group.label && (
                  <p
                    className="mb-1.5 px-3 font-semibold uppercase tracking-wider text-[color:var(--admin-fg-on-dark-muted)]"
                    style={{ fontSize: '0.6875rem' }}
                  >
                    {group.label}
                  </p>
                )}
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(pathname, item);
                    const count = item.badgeKey ? badges[item.badgeKey] : 0;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? 'page' : undefined}
                          className={`flex items-center gap-3 rounded-[var(--admin-radius)] px-3 py-2 font-medium transition-colors ${
                            active
                              ? 'bg-[color:var(--admin-bg-sidebar-active)] text-[color:var(--admin-fg-sidebar-active)]'
                              : 'text-[color:var(--admin-fg-on-dark)] hover:bg-[color:var(--admin-bg-sidebar-hover)]'
                          }`}
                          style={{ fontSize: 'var(--admin-text-sm)' }}
                        >
                          <Icon
                            className={`h-[1.05rem] w-[1.05rem] shrink-0 ${active ? '' : 'text-[color:var(--admin-fg-on-dark-muted)]'}`}
                            aria-hidden
                          />
                          <span className="flex-1 truncate">{item.label}</span>
                          {count > 0 && (
                            <span
                              className={`rounded-full px-1.5 py-0.5 font-bold leading-none tabular-nums ${
                                active ? 'bg-[color:var(--admin-bg-sidebar)] text-white' : 'bg-[color:var(--admin-bg-sidebar-active)] text-[color:var(--admin-fg-sidebar-active)]'
                              }`}
                              style={{ fontSize: '0.6875rem' }}
                              aria-label={`${count} unread`}
                            >
                              {count > 99 ? '99+' : count}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <div className="space-y-1 border-t border-[color:var(--admin-sidebar-border)] p-3">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 rounded-[var(--admin-radius)] px-3 py-2 text-[color:var(--admin-fg-on-dark)] hover:bg-[color:var(--admin-bg-sidebar-hover)]"
              style={{ fontSize: 'var(--admin-text-sm)' }}
            >
              <ExternalLink className="h-[1.05rem] w-[1.05rem] text-[color:var(--admin-fg-on-dark-muted)]" aria-hidden />
              View website
            </a>
            <div className="flex items-center gap-3 rounded-[var(--admin-radius)] px-3 py-2">
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color:var(--admin-bg-sidebar-active)] font-bold text-[color:var(--admin-fg-sidebar-active)]"
                style={{ fontSize: 'var(--admin-text-sm)' }}
                aria-hidden
              >
                {initial}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium" style={{ fontSize: 'var(--admin-text-sm)' }}>
                  {admin?.name || 'Staff'}
                </span>
                <span className="block truncate text-[color:var(--admin-fg-on-dark-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                  {admin?.email || ''}
                </span>
              </span>
              <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                title="Sign out"
                className="rounded-lg p-2 text-[color:var(--admin-fg-on-dark-muted)] hover:bg-[color:var(--admin-bg-sidebar-hover)] hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-7 lg:px-8 lg:py-8">
          <div className="mx-auto w-full" style={{ maxWidth: 'var(--admin-content-max)' }}>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
