'use client';

import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Check, Copy, ExternalLink, FileText, Loader2, Trash2, X } from 'lucide-react';
import { csrfHeadersAsync } from '@/lib/csrf';
import useAdminData from '@/hooks/useAdminData';
import { describeApiError } from '@/hooks/useEntityGallery';
import SiteImage from '@/components/SiteImage';
import { Field, StatusPill } from '@/components/admin/ui';
import { STATUS_NOTE, copyableUrl, dimensions, displayUrl, formatBytes, formatDate, scopeLabel } from './mediaMeta';

const small = { fontSize: 'var(--admin-text-xs)' };

export function Thumb({ item, className = '', sizes = '96px' }) {
  const original = displayUrl(item.url || item.path);
  const preview = displayUrl(item.thumbUrl) || original;
  const usingThumb = Boolean(item.thumbUrl);
  return (
    <span
      className={`relative flex items-center justify-center overflow-hidden bg-[color:var(--admin-bg-muted)] text-[color:var(--admin-fg-muted)] ${className}`}
      style={item.blurHash ? { backgroundImage: `url(${item.blurHash})`, backgroundSize: 'cover' } : undefined}
    >
      {item.isDocument ? (
        <FileText className="h-8 w-8" aria-hidden />
      ) : preview ? (
        <SiteImage
          src={preview}
          alt=""
          fill
          sizes={sizes}
          unoptimized={usingThumb}
          className="object-cover"
        />
      ) : null}
    </span>
  );
}

/** Where a file is used. Shown in the details dialog and before deleting. */
export function UsageList({ id, onLoaded }) {
  const { data, error, isLoading } = useAdminData(`/api/media/${id}/usage`, { revalidateOnMount: true, dedupingInterval: 0 });
  const usage = data?.data;
  useEffect(() => {
    if (usage) onLoaded?.(usage);
  }, [usage, onLoaded]);

  if (isLoading) {
    return (
      <p className="flex items-center gap-2 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Checking where it is used…
      </p>
    );
  }
  if (error || !usage) return <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }}>Could not check where this file is used.</p>;
  if (!usage.checked) return <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }}>Usage can’t be checked for this file.</p>;
  if (usage.total === 0) {
    return (
      <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
        Not used anywhere. Safe to delete.
      </p>
    );
  }
  return (
    <ul className="divide-y divide-[color:var(--admin-border)] rounded-lg border border-[color:var(--admin-border)]">
      {usage.places.map((p) => (
        <li key={`${p.table}:${p.id}`} className="flex items-center justify-between gap-3 px-3 py-2" style={{ fontSize: 'var(--admin-text-sm)' }}>
          <span className="min-w-0">
            <span className="block truncate font-medium text-[color:var(--admin-fg)]">{p.label}</span>
            <span className="text-[color:var(--admin-fg-muted)]" style={small}>
              {p.type}
            </span>
          </span>
          {p.href && (
            <Link href={p.href} className="admin-btn admin-btn-ghost admin-btn-sm shrink-0">
              Open
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function MediaDetails({ item, onClose, onSaved, onDelete }) {
  const titleId = useId();
  const [alt, setAlt] = useState(item.alt || '');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const src = displayUrl(item.url || item.path);
  const changed = alt.trim() !== (item.alt || '');
  const note = STATUS_NOTE[item.status];

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !saving && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, saving]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(copyableUrl(item.url));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Could not copy. Select the address and copy it manually.');
    }
  }

  async function saveAlt() {
    setSaving(true);
    try {
      const res = await fetch(`/api/media/${item.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ alt: alt.trim() }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(describeApiError(out, 'Could not save the description'));
      toast.success('Description saved');
      onSaved(out.item);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  const rows = [
    ['File', item.name],
    ['Type', item.mimeType || 'Unknown'],
    ['Size', item.size ? formatBytes(item.size) : '–'],
    ['Dimensions', dimensions(item) || '–'],
    ['Area', scopeLabel(item.scope)],
    ['Folder', item.folder],
    ['Added', formatDate(item.createdAt)],
  ];

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-[#2f1f14]/55" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="admin-surface relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden p-0" style={{ boxShadow: 'var(--admin-shadow-lg)' }}>
        <div className="flex items-start justify-between gap-3 border-b border-[color:var(--admin-border)] px-5 py-3">
          <div className="min-w-0">
            <h2 id={titleId} className="truncate font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-lg)' }}>
              {item.name}
            </h2>
            {note && <StatusPill tone={note.tone}>{note.label}</StatusPill>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="admin-btn admin-btn-ghost admin-btn-icon -mr-2">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 gap-5 overflow-y-auto p-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div>
            <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-[color:var(--admin-bg-muted)]">
              {item.isDocument ? (
                <FileText className="h-16 w-16 text-[color:var(--admin-fg-muted)]" aria-hidden />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt={item.alt || ''} className="h-full w-full object-contain" />
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={copy} className="admin-btn admin-btn-secondary admin-btn-sm">
                {copied ? <Check className="h-4 w-4 text-[color:var(--admin-success)]" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                {copied ? 'Copied' : 'Copy address'}
              </button>
              <a href={src} target="_blank" rel="noopener noreferrer" className="admin-btn admin-btn-secondary admin-btn-sm">
                <ExternalLink className="h-4 w-4" aria-hidden /> Open original
              </a>
            </div>
          </div>

          <div className="min-w-0 space-y-5">
            <Field label="Description (alt text)" hint="Read by screen readers and search engines. Used when this file has no description of its own." htmlFor="media-alt">
              <input id="media-alt" className="admin-input" value={alt} maxLength={200} onChange={(e) => setAlt(e.target.value)} placeholder="e.g. Trekkers at Everest Base Camp" />
            </Field>
            <div>
              <button type="button" className="admin-btn admin-btn-primary admin-btn-sm" disabled={!changed || saving} onClick={saveAlt}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                Save description
              </button>
            </div>

            <div>
              <h3 className="mb-2 font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                Used in
              </h3>
              <UsageList id={item.id} />
            </div>

            <dl className="divide-y divide-[color:var(--admin-border)] rounded-lg border border-[color:var(--admin-border)] px-3">
              {rows.map(([k, v]) => (
                <div key={k} className="flex items-start justify-between gap-4 py-2" style={{ fontSize: 'var(--admin-text-sm)' }}>
                  <dt className="shrink-0 text-[color:var(--admin-fg-muted)]">{k}</dt>
                  <dd className="min-w-0 break-all text-right text-[color:var(--admin-fg)]">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[color:var(--admin-border)] px-5 py-3">
          <button type="button" className="admin-btn admin-btn-secondary hover:!text-[color:var(--admin-danger)]" onClick={() => onDelete(item)}>
            <Trash2 className="h-4 w-4" aria-hidden /> Delete
          </button>
          <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
