'use client';

import LOGO_URL from '@/app/assets/brand/logo.webp';
import Link from 'next/link';
import Image from '@/components/SiteImage';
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
  PanelLeftClose,
  PanelLeftOpen,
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
  KeyRound,
} from 'lucide-react';
import useAdminData from '@/hooks/useAdminData';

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
      { href: '/admin/chatbot', label: 'Chatbot', icon: Bot, badgeKey: 'waitingChats' },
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
      { href: '/admin/seo-checklist', label: 'SEO checklist', icon: CheckSquare },
      { href: '/admin/change-password', label: 'Change password', icon: KeyRound },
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

const SIDEBAR_KEY = 'yh-admin-sidebar';

export default function AdminShell({ children, admin = null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // Large screens can hide the sidebar. Start shown so the server HTML matches the first client paint.
  const [sidebarHidden, setSidebarHidden] = useState(false);
  const [wide, setWide] = useState(false);
  const authPages = pathname === '/admin/login' || pathname === '/admin/signup' || pathname === '/admin/forgot-password';

  // Unread contact messages -> sidebar badge (cached; refreshed every minute and on focus)
  const { data: unread } = useAdminData(authPages ? null : '/api/contact/admin/unread-count', {
    refreshInterval: 60_000,
    revalidateOnFocus: true,
  });
  const { data: chats } = useAdminData(authPages ? null : '/api/chatbot/admin/conversations/waiting-count', {
    refreshInterval: 30_000,
    revalidateOnFocus: true,
  });
  const badges = { unreadMessages: unread?.count || 0, waitingChats: chats?.count || 0 };

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    try {
      if (localStorage.getItem(SIDEBAR_KEY) === 'hidden') setSidebarHidden(true);
    } catch {
      /* private mode */
    }
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  function setDesktopSidebar(hidden) {
    setSidebarHidden(hidden);
    try {
      localStorage.setItem(SIDEBAR_KEY, hidden ? 'hidden' : 'shown');
    } catch {
      /* private mode */
    }
  }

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

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    router.push('/admin/login');
    router.refresh();
  }

  if (authPages) return children;

  const initial = (admin?.name || admin?.email || 'S').trim().charAt(0).toUpperCase();

  return (
    <div className={`admin-root min-h-screen${sidebarHidden ? ' admin-sidebar-collapsed' : ''}`}>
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
          inert={wide && sidebarHidden ? true : undefined}
          aria-hidden={wide && sidebarHidden ? true : undefined}
          className={`fixed inset-y-0 left-0 z-50 flex w-[var(--admin-sidebar-w)] flex-col overflow-hidden bg-[color:var(--admin-bg-sidebar)] text-[color:var(--admin-fg-on-dark)] transition-[transform,width] duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 ${
            open ? 'translate-x-0' : '-translate-x-full'
          } ${sidebarHidden ? 'lg:w-0 lg:-translate-x-full' : 'lg:w-[var(--admin-sidebar-w)] lg:translate-x-0'}`}
        >
          <div className="flex items-center gap-2 border-b border-[color:var(--admin-sidebar-border)] px-4 py-4">
            <div className="min-w-0 flex-1">
              <Brand />
            </div>
            <button
              type="button"
              className="hidden shrink-0 rounded-lg p-2 text-[color:var(--admin-fg-on-dark-muted)] hover:bg-[color:var(--admin-bg-sidebar-hover)] hover:text-white lg:inline-flex"
              aria-label="Hide sidebar"
              aria-controls="admin-sidebar"
              aria-expanded={!sidebarHidden}
              onClick={() => setDesktopSidebar(true)}
            >
              <PanelLeftClose className="h-5 w-5" aria-hidden />
            </button>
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
                              aria-label={`${count} waiting`}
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

        <div className="min-w-0 flex-1">
          {sidebarHidden && (
            <div
              className="sticky top-0 z-30 hidden items-center gap-3 border-b border-[color:var(--admin-border)] bg-[color:var(--admin-bg)] px-4 lg:flex lg:px-8"
              style={{ height: 'var(--admin-topbar-h)' }}
            >
              <button
                type="button"
                className="rounded-lg p-2 text-[color:var(--admin-fg)] hover:bg-[color:var(--admin-bg-muted)]"
                aria-label="Show sidebar"
                aria-controls="admin-sidebar"
                aria-expanded={false}
                onClick={() => setDesktopSidebar(false)}
              >
                <PanelLeftOpen className="h-5 w-5" aria-hidden />
              </button>
              <span className="font-semibold tracking-tight text-[color:var(--admin-fg)]">Yatra Himalaya Admin</span>
            </div>
          )}
          <main className="min-w-0 px-4 py-5 sm:px-6 sm:py-7 lg:px-8 lg:py-8">
            <div
              className="mx-auto w-full"
              style={{
                maxWidth: sidebarHidden
                  ? 'calc(var(--admin-content-max) + var(--admin-sidebar-w))'
                  : 'var(--admin-content-max)',
              }}
            >
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
