'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Check, ChevronLeft, ChevronRight, Copy, Image as ImageIcon, Info, LayoutGrid, List as ListIcon, Trash2, TriangleAlert } from 'lucide-react';
import { csrfHeadersAsync } from '@/lib/csrf';
import useAdminData from '@/hooks/useAdminData';
import { describeApiError } from '@/hooks/useEntityGallery';
import { Button, EmptyState, ErrorState, FilterSelect, IconButton, PageHeader, SearchInput, Skeleton, StatusPill, Surface } from '@/components/admin/ui';
import MediaDetails, { Thumb, UsageList } from './MediaDetails';
import MediaUploader from './MediaUploader';
import { SORTS, STATUS_NOTE, copyableUrl, dimensions, formatBytes, formatDate, scopeLabel } from './mediaMeta';

const API = '/api/media';
const PAGE_SIZE = 24;
const muted = { fontSize: 'var(--admin-text-xs)' };

function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function Checkbox({ checked, onChange, label, className = '' }) {
  return (
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      aria-label={label}
      className={`h-4 w-4 cursor-pointer rounded border-[color:var(--admin-border-strong)] accent-[color:var(--admin-accent)] ${className}`}
    />
  );
}

/** Confirms deleting one or many files and says where they are still used. */
function DeleteDialog({ items, busy, onCancel, onConfirm }) {
  const [usage, setUsage] = useState(null);
  const single = items.length === 1 ? items[0] : null;
  const [counts, setCounts] = useState({ checked: 0, used: 0, done: false });

  // For several files we check each one quietly and show a single warning line
  useEffect(() => {
    if (single) return undefined;
    let cancelled = false;
    (async () => {
      let used = 0;
      for (const it of items) {
        try {
          const res = await fetch(`${API}/${it.id}/usage`, { credentials: 'include' });
          const out = await res.json();
          if (out?.data?.total > 0) used += 1;
        } catch {
          // best effort
        }
        if (cancelled) return;
      }
      if (!cancelled) setCounts({ checked: items.length, used, done: true });
    })();
    return () => {
      cancelled = true;
    };
  }, [items, single]);

  useEffect(() => {
    // Capture phase: Escape closes only this dialog, not the details dialog behind it
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      if (!busy) onCancel();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [busy, onCancel]);

  const inUse = single ? usage?.total > 0 : counts.used > 0;
  const onLoaded = useCallback((u) => setUsage(u), []);

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-4 sm:items-center">
      <button type="button" aria-label="Close dialog" className="absolute inset-0 bg-[#2f1f14]/55" onClick={() => !busy && onCancel()} />
      <div role="alertdialog" aria-modal="true" aria-label="Delete files" className="admin-surface relative w-full max-w-md p-5 sm:p-6" style={{ boxShadow: 'var(--admin-shadow-lg)' }}>
        <h2 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-lg)' }}>
          {single ? `Delete ${single.name}?` : `Delete ${items.length} files?`}
        </h2>
        <p className="mt-2 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          The file is removed from the server for good. This can’t be undone.
        </p>
        <div className="mt-4">
          {single ? (
            <UsageList id={single.id} onLoaded={onLoaded} />
          ) : counts.done ? (
            counts.used === 0 ? (
              <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }}>None of these files are used anywhere.</p>
            ) : null
          ) : (
            <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }}>Checking where these files are used…</p>
          )}
          {inUse && (
            <div role="alert" className="mt-3 flex items-start gap-2 rounded-lg bg-[color:var(--admin-warning-subtle)] px-3 py-2 text-[color:var(--admin-warning)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>
                {single
                  ? 'This image is still used. Deleting it leaves a broken image on those pages until you replace it.'
                  : `${counts.used} of these ${counts.used === 1 ? 'is' : 'are'} still used on the website. Deleting leaves broken images until replaced.`}
              </span>
            </div>
          )}
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="admin-btn admin-btn-secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <Button variant="danger-solid" loading={busy} onClick={onConfirm}>
            {inUse ? 'Delete anyway' : single ? 'Delete file' : `Delete ${items.length} files`}
          </Button>
        </div>
      </div>
    </div>
  );
}

function CopyButton({ item }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(copyableUrl(item.url));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error('Could not copy the address');
    }
  }
  return (
    <IconButton label={copied ? 'Copied' : 'Copy address'} onClick={copy}>
      {copied ? <Check className="h-4 w-4 text-[color:var(--admin-success)]" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
    </IconButton>
  );
}

function MediaCard({ item, selected, onSelect, onOpen, onDelete }) {
  const note = STATUS_NOTE[item.status];
  return (
    <li className={`admin-surface relative flex flex-col overflow-hidden p-0 transition-shadow ${selected ? 'ring-2 ring-[color:var(--admin-accent)]' : ''}`}>
      <div className="relative">
        <button type="button" onClick={() => onOpen(item)} aria-label={`Open details for ${item.name}`} className="block w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-[color:var(--admin-accent)]">
          <Thumb item={item} className="aspect-[4/3] w-full" sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 256px" />
        </button>
        <span className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-md bg-white/90 shadow-sm">
          <Checkbox checked={selected} onChange={(v) => onSelect(item, v)} label={`Select ${item.name}`} />
        </span>
        {note && (
          <span className="absolute right-2 top-2">
            <StatusPill tone={note.tone}>{note.label}</StatusPill>
          </span>
        )}
      </div>
      <div className="min-w-0 space-y-1 px-3 pb-1 pt-3">
        <p className="truncate font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }} title={item.name}>
          {item.name}
        </p>
        <p className="truncate text-[color:var(--admin-fg-muted)]" style={muted}>
          {[item.size ? formatBytes(item.size) : null, dimensions(item), scopeLabel(item.scope)].filter(Boolean).join(' · ')}
        </p>
        {!item.alt && !item.isDocument && (
          <p className="text-[color:var(--admin-warning)]" style={muted}>
            No description
          </p>
        )}
      </div>
      <div className="mt-auto flex items-center justify-between gap-1 px-2 pb-2 pt-1">
        <span className="px-1 text-[color:var(--admin-fg-muted)]" style={muted}>
          {formatDate(item.createdAt)}
        </span>
        <div className="flex items-center">
          <CopyButton item={item} />
          <IconButton label="Details" onClick={() => onOpen(item)}>
            <Info className="h-4 w-4" aria-hidden />
          </IconButton>
          <IconButton label="Delete" className="hover:!text-[color:var(--admin-danger)]" onClick={() => onDelete([item])}>
            <Trash2 className="h-4 w-4" aria-hidden />
          </IconButton>
        </div>
      </div>
    </li>
  );
}

function MediaRow({ item, selected, onSelect, onOpen, onDelete }) {
  return (
    <tr className={selected ? 'bg-[color:var(--admin-accent-subtle)]' : ''}>
      <td className="w-10">
        <Checkbox checked={selected} onChange={(v) => onSelect(item, v)} label={`Select ${item.name}`} />
      </td>
      <td>
        <button type="button" onClick={() => onOpen(item)} className="flex min-w-0 items-center gap-3 text-left">
          <Thumb item={item} className="h-11 w-14 shrink-0 rounded-md" sizes="64px" />
          <span className="min-w-0">
            <span className="block max-w-[12rem] truncate lg:max-w-[18rem] font-medium text-[color:var(--admin-fg)]">{item.name}</span>
            {!item.alt && !item.isDocument && (
              <span className="text-[color:var(--admin-warning)]" style={muted}>
                No description
              </span>
            )}
          </span>
        </button>
      </td>
      <td>{scopeLabel(item.scope)}</td>
      <td className="whitespace-nowrap tabular-nums">{item.size ? formatBytes(item.size) : '–'}</td>
      <td className="hidden whitespace-nowrap tabular-nums xl:table-cell">{dimensions(item) || '–'}</td>
      <td className="hidden whitespace-nowrap lg:table-cell">{formatDate(item.createdAt)}</td>
      <td>
        <div className="flex items-center justify-end">
          <CopyButton item={item} />
          <IconButton label="Details" onClick={() => onOpen(item)}>
            <Info className="h-4 w-4" aria-hidden />
          </IconButton>
          <IconButton label="Delete" className="hover:!text-[color:var(--admin-danger)]" onClick={() => onDelete([item])}>
            <Trash2 className="h-4 w-4" aria-hidden />
          </IconButton>
        </div>
      </td>
    </tr>
  );
}

export default function AdminMediaPage() {
  const [query, setQuery] = useState('');
  const q = useDebounced(query.trim());
  const [scope, setScope] = useState('');
  const [type, setType] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [view, setView] = useState('grid');
  const [selected, setSelected] = useState(() => new Map());
  const [openItem, setOpenItem] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('admin.media.view');
      if (saved === 'list' || saved === 'grid') setView(saved);
    } catch {
      // storage unavailable
    }
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  const chooseView = (v) => {
    setView(v);
    try {
      localStorage.setItem('admin.media.view', v);
    } catch {
      // ignore
    }
  };

  useEffect(() => setPage(1), [q, scope, type, sort]);

  const params = new URLSearchParams({ limit: String(PAGE_SIZE), page: String(page), sort });
  if (q) params.set('q', q);
  if (scope) params.set('scope', scope);
  if (type) params.set('type', type);
  const { data, error, isLoading, refresh } = useAdminData(`${API}?${params.toString()}`);
  const summary = useAdminData(`${API}/summary`);

  const items = useMemo(() => data?.items || [], [data]);
  const total = data?.total ?? items.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const stats = summary.data?.data || {};
  const scopes = stats.scopes || [];
  const quotaPct = stats.quotaBytes > 0 ? Math.min(100, Math.round((stats.usedBytes / stats.quotaBytes) * 100)) : null;
  const filtered = Boolean(q || scope || type);

  const allOnPage = items.length > 0 && items.every((i) => selected.has(i.id));
  const select = (item, on) =>
    setSelected((prev) => {
      const next = new Map(prev);
      if (on) next.set(item.id, item);
      else next.delete(item.id);
      return next;
    });
  const selectPage = (on) =>
    setSelected((prev) => {
      const next = new Map(prev);
      items.forEach((i) => (on ? next.set(i.id, i) : next.delete(i.id)));
      return next;
    });
  const clearSelection = () => setSelected(new Map());

  const reload = () => {
    refresh();
    summary.refresh();
  };

  async function confirmDelete() {
    if (!toDelete?.length) return;
    setDeleting(true);
    let removed = 0;
    const failed = [];
    for (const it of toDelete) {
      try {
        const res = await fetch(`${API}/${it.id}`, {
          method: 'DELETE',
          credentials: 'include',
          headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ id: it.id }),
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(describeApiError(out, 'failed'));
        removed += 1;
      } catch (err) {
        failed.push(`${it.name}: ${err.message}`);
      }
    }
    setDeleting(false);
    const gone = new Set(toDelete.map((i) => i.id));
    setToDelete(null);
    setOpenItem(null);
    setSelected((prev) => {
      const next = new Map(prev);
      gone.forEach((id) => next.delete(id));
      return next;
    });
    if (removed) toast.success(removed === 1 ? 'File deleted' : `${removed} files deleted`);
    if (failed.length) toast.error(failed[0] + (failed.length > 1 ? ` (+${failed.length - 1} more)` : ''));
    if (removed >= items.length && page > 1) setPage(page - 1);
    reload();
  }

  const clearFilters = () => {
    setQuery('');
    setScope('');
    setType('');
  };
  const firstRow = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastRow = Math.min(total, page * PAGE_SIZE);
  const rowHandlers = { onSelect: select, onOpen: setOpenItem, onDelete: setToDelete };
  const showList = view === 'list' && !narrow;

  return (
    <div>
      <PageHeader
        title="Media library"
        description="Find a file, see where it is used, and upload only when you need to."
        actions={
          <button type="button" className="admin-btn admin-btn-primary" onClick={() => setUploadOpen((open) => !open)}>
            {uploadOpen ? 'Hide upload' : 'Upload files'}
          </button>
        }
      />

      <p className="mb-4 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
        {stats.total ?? '–'} files
        {stats.usedBytes != null ? ` · ${formatBytes(stats.usedBytes)}` : ''}
        {quotaPct != null ? ` of ${formatBytes(stats.quotaBytes)}` : ''}
        {stats.failed ? ` · ${stats.failed} need attention` : ''}
      </p>

      <div hidden={!uploadOpen}>
        <MediaUploader
          onUploaded={(n) => {
            toast.success(`${n} ${n === 1 ? 'file' : 'files'} added`);
            setSort('newest');
            setPage(1);
            setUploadOpen(true);
            reload();
          }}
        />
      </div>

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap xl:max-w-4xl xl:flex-nowrap">
          <SearchInput value={query} onChange={setQuery} placeholder="Search file name, description or folder…" className="w-full min-w-0 sm:flex-1" />
          <FilterSelect value={scope} onChange={setScope} label="Filter by area" className="sm:w-44">
            <option value="">All areas</option>
            {scopes.map((s) => (
              <option key={s.scope} value={s.scope}>
                {scopeLabel(s.scope)} ({s.count})
              </option>
            ))}
          </FilterSelect>
          <FilterSelect value={type} onChange={setType} label="Filter by type" className="sm:w-36">
            <option value="">All types</option>
            <option value="image">Images</option>
            <option value="document">PDFs</option>
          </FilterSelect>
          <FilterSelect value={sort} onChange={setSort} label="Sort files" className="sm:w-40">
            {Object.entries(SORTS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </FilterSelect>
        </div>
        <div role="group" aria-label="Layout" className="hidden shrink-0 self-start rounded-[var(--admin-radius)] border border-[color:var(--admin-border-strong)] bg-[color:var(--admin-bg-elevated)] p-0.5 sm:flex xl:self-auto">
          {[
            ['grid', LayoutGrid, 'Grid view'],
            ['list', ListIcon, 'List view'],
          ].map(([key, Icon, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              aria-label={label}
              title={label}
              onClick={() => chooseView(key)}
              className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                view === key ? 'bg-[color:var(--admin-accent-subtle)] text-[color:var(--admin-accent)]' : 'text-[color:var(--admin-fg-muted)] hover:text-[color:var(--admin-fg)]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden />
            </button>
          ))}
        </div>
      </div>

      {selected.size > 0 && (
        <div role="region" aria-label="Selection" className="sticky top-2 z-20 mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--admin-radius-lg)] border border-[color:var(--admin-accent)] bg-[color:var(--admin-bg-elevated)] px-4 py-2.5" style={{ boxShadow: 'var(--admin-shadow-md)' }}>
          <p className="font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
            {selected.size} selected
          </p>
          <div className="flex items-center gap-2">
            <button type="button" className="admin-btn admin-btn-ghost admin-btn-sm" onClick={clearSelection}>
              Clear
            </button>
            <button type="button" className="admin-btn admin-btn-danger admin-btn-sm" onClick={() => setToDelete([...selected.values()])}>
              <Trash2 className="h-4 w-4" aria-hidden /> Delete
            </button>
          </div>
        </div>
      )}

      {error && !data ? (
        <ErrorState message="We couldn't load the media library." onRetry={reload} />
      ) : isLoading ? (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <li key={i} className="admin-surface overflow-hidden p-0">
              <Skeleton className="aspect-[4/3] w-full !rounded-none" />
              <div className="space-y-2 p-3">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </li>
          ))}
        </ul>
      ) : items.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title={filtered ? 'No matching files' : 'No files yet'}
          description={filtered ? 'Try a different search or filter.' : 'Use Upload files to add your first images.'}
          action={
            filtered ? (
              <button type="button" className="admin-btn admin-btn-secondary" onClick={clearFilters}>
                Clear filters
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="mb-2 flex items-center gap-2 px-1">
            <Checkbox checked={allOnPage} onChange={selectPage} label="Select all files on this page" />
            <span className="text-[color:var(--admin-fg-muted)]" style={muted}>
              Select all on this page
            </span>
          </div>

          {!showList && (
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {items.map((m) => (
                <MediaCard key={m.id} item={m} selected={selected.has(m.id)} {...rowHandlers} />
              ))}
            </ul>
          )}

          {showList && (
            <Surface className="overflow-hidden p-0">
              <div className="overflow-x-auto">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th className="w-10">
                        <span className="sr-only">Select</span>
                      </th>
                      <th>File</th>
                      <th>Area</th>
                      <th>Size</th>
                      <th className="hidden xl:table-cell">Dimensions</th>
                      <th className="hidden lg:table-cell">Added</th>
                      <th>
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((m) => (
                      <MediaRow key={m.id} item={m} selected={selected.has(m.id)} {...rowHandlers} />
                    ))}
                  </tbody>
                </table>
              </div>
            </Surface>
          )}

          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-[color:var(--admin-fg-muted)]" style={muted}>
              Showing {firstRow}–{lastRow} of {total}
            </p>
            {pageCount > 1 && (
              <div className="flex items-center gap-1">
                <IconButton label="Previous page" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                  <ChevronLeft className="h-4 w-4" aria-hidden />
                </IconButton>
                <span className="px-2 tabular-nums text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                  {page} / {pageCount}
                </span>
                <IconButton label="Next page" disabled={page >= pageCount} onClick={() => setPage((p) => Math.min(pageCount, p + 1))}>
                  <ChevronRight className="h-4 w-4" aria-hidden />
                </IconButton>
              </div>
            )}
          </div>
        </>
      )}

      {openItem && (
        <MediaDetails
          key={openItem.id}
          item={openItem}
          onClose={() => setOpenItem(null)}
          onSaved={(updated) => {
            setOpenItem({ ...openItem, ...updated });
            reload();
          }}
          onDelete={(it) => setToDelete([it])}
        />
      )}

      {toDelete && <DeleteDialog items={toDelete} busy={deleting} onCancel={() => setToDelete(null)} onConfirm={confirmDelete} />}
    </div>
  );
}
