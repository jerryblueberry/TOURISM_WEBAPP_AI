'use client';

import { csrfHeadersAsync } from '@/lib/csrf';
import { describeApiError } from '@/hooks/useEntityGallery';

/** Small pieces shared by the admin inbox-style pages (Messages, Inquiries). */

export function createApi(base) {
  return async function call(method, path, body) {
    const res = await fetch(`${base}${path}`, {
      method,
      credentials: 'include',
      headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(describeApiError(out, 'Something went wrong. Please try again.'));
    return out;
  };
}

export function listTime(iso) {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const opts = d.getFullYear() === now.getFullYear() ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' };
  return d.toLocaleDateString([], opts);
}

export function ago(iso) {
  const secs = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (secs < 60) return 'just now';
  if (secs < 3600) return `${Math.floor(secs / 60)} min ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)} h ago`;
  const d = Math.floor(secs / 86400);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}

export function initials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] || '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

export function Avatar({ name, highlight = false }) {
  return (
    <span
      aria-hidden
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-semibold ${
        highlight ? 'bg-[color:var(--admin-accent)] text-[color:var(--admin-accent-fg)]' : 'bg-[color:var(--admin-accent-subtle)] text-[color:var(--admin-accent)]'
      }`}
      style={{ fontSize: 'var(--admin-text-xs)' }}
    >
      {initials(name)}
    </span>
  );
}
