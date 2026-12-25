'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from '@/components/SiteImage';
import { useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Star, MapPin, ExternalLink, Eye, EyeOff, FileEdit, ChevronLeft, ChevronRight } from 'lucide-react';
import { csrfHeadersAsync } from '@/lib/csrf';
import useAdminData from '@/hooks/useAdminData';
import { describeApiError } from '@/hooks/useEntityGallery';
import {
  PageHeader,
  Surface,
  EmptyState,
  ErrorState,
  StatusPill,
  Skeleton,
  StatCard,
  SearchInput,
  FilterSelect,
  SegmentedControl,
  Switch,
  IconButton,
  ConfirmDialog,
} from '@/components/admin/ui';

const PAGE_SIZE = 20;

const STATUS_TONE = { PUBLISHED: 'success', DRAFT: 'warning', ARCHIVED: 'neutral', SCHEDULED: 'accent' };
const STATUS_LABEL = { PUBLISHED: 'Published', DRAFT: 'Draft', ARCHIVED: 'Archived', SCHEDULED: 'Scheduled' };

function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function normalize(r) {
  return {
    id: r.id || r._id,
    name: r.name,
    slug: r.slug,
    image: r.image || '',
    countryId: r.countryId,
    countryName: r.countryLabel || r.countryName || '',
    countrySlug: r.countrySlug || '',
    summary: r.shortDescription || '',
    status: r.status || 'PUBLISHED',
    visible: Boolean(r.visible),
    featured: Boolean(r.featured),
    treks: r.trekCount ?? r.stats?.totalTreks ?? 0,
    tours: r.tourCount ?? r.stats?.totalTours ?? 0,
  };
}

function Thumb({ region, size = 44 }) {
  return (
    <span
      className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[color:var(--admin-bg-muted)] text-[color:var(--admin-fg-muted)]"
      style={{ width: size, height: size }}
    >
      {region.image ? (
        <Image src={region.image} alt="" fill sizes={`${size}px`} className="object-cover" />
      ) : (
        <MapPin className="h-5 w-5" aria-hidden />
      )}
    </span>
  );
}

function NameCell({ region }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Thumb region={region} />
      <div className="min-w-0">
        <p className="truncate font-semibold text-[color:var(--admin-fg)]">{region.name}</p>
        <p className="truncate text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
          {region.countryName ? `${region.countryName} · ` : ''}/{region.slug}
        </p>
      </div>
    </div>
  );
}

function RowActions({ region, onDelete }) {
  const publicHref = region.countrySlug ? `/${region.countrySlug}/${region.slug}` : null;
  return (
    <div className="flex items-center justify-end gap-0.5">
      {publicHref && (
        <Link
          href={publicHref}
          target="_blank"
          rel="noreferrer"
          className="admin-btn admin-btn-ghost admin-btn-icon"
          aria-label={`View ${region.name} on the website`}
          title="View on website"
        >
          <ExternalLink className="h-4 w-4" aria-hidden />
        </Link>
      )}
      <Link
        href={`/admin/regions/${region.id}/edit`}
        className="admin-btn admin-btn-ghost admin-btn-icon"
        aria-label={`Edit ${region.name}`}
        title="Edit"
      >
        <Pencil className="h-4 w-4" aria-hidden />
      </Link>
      <IconButton
        label={`Delete ${region.name}`}
        onClick={() => onDelete(region)}
        className="hover:!bg-[color:var(--admin-danger-subtle)] hover:!text-[color:var(--admin-danger)]"
      >
        <Trash2 className="h-4 w-4" aria-hidden />
      </IconButton>
    </div>
  );
}

function FeaturedToggle({ region, onToggle }) {
  return (
    <IconButton
      label={region.featured ? 'Remove from featured' : 'Mark as featured'}
      aria-pressed={region.featured}
      onClick={() => onToggle(region, 'featured')}
    >
      <Star className={`h-4 w-4 ${region.featured ? 'fill-[#d99a3c] text-[#d99a3c]' : 'text-[color:var(--admin-fg-muted)]'}`} aria-hidden />
    </IconButton>
  );
}

function RegionsList() {
  const search = useSearchParams();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [countryId, setCountryId] = useState('');
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  // null until the viewport is known, so the hidden layout never downloads its photos
  const [wide, setWide] = useState(null);
  const q = useDebounced(query.trim());

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const countries = useAdminData('/api/countries?admin=true&limit=100&fields=options');
  const countryList = useMemo(
    () => (countries.data?.items || countries.data?.data || []).map((c) => ({ id: c.id || c._id, name: c.name, slug: c.slug })),
    [countries.data]
  );

  // Arriving from "Regions" on a country row: /admin/regions?country=nepal
  const presetCountry = search.get('country');
  useEffect(() => {
    if (!presetCountry || !countryList.length) return;
    const match = countryList.find((c) => c.slug === presetCountry);
    if (match) setCountryId(match.id);
  }, [presetCountry, countryList]);

  // Any filter change goes back to the first page.
  useEffect(() => setPage(1), [q, filter, countryId]);

  const params = new URLSearchParams({ admin: 'true', limit: String(PAGE_SIZE), page: String(page) });
  if (q) params.set('q', q);
  if (countryId) params.set('countryId', countryId);
  if (filter === 'published') params.set('status', 'PUBLISHED');
  if (filter === 'draft') params.set('status', 'DRAFT');
  if (filter === 'hidden') params.set('visible', 'false');
  if (filter === 'featured') params.set('featured', 'true');
  const listKey = `/api/regions?${params.toString()}`;

  const { data, error, isLoading, mutate, refresh } = useAdminData(listKey);
  const summary = useAdminData('/api/regions/summary');

  const regions = useMemo(() => (data?.items || data?.data || []).map(normalize), [data]);
  const total = data?.total ?? regions.length;
  const stats = summary.data?.data || {};
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  /** Optimistic toggle: flips instantly, rolls back if the server rejects it. */
  async function toggle(region, field) {
    const next = !region[field];
    const apply = (current) => {
      const list = (current?.items || current?.data || []).map((r) => ((r.id || r._id) === region.id ? { ...r, [field]: next } : r));
      return { ...current, items: list, data: list };
    };
    try {
      await mutate(
        async (current) => {
          const res = await fetch(`/api/regions/${region.id}`, {
            method: 'PATCH',
            credentials: 'include',
            headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ [field]: next }),
          });
          if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new Error(describeApiError(body, 'update failed'));
          }
          return apply(current);
        },
        { optimisticData: apply, rollbackOnError: true, populateCache: true, revalidate: true }
      );
      summary.refresh();
    } catch (err) {
      toast.error(`Could not update ${region.name}: ${err.message}`);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/regions/${toDelete.id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: await csrfHeadersAsync(),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(describeApiError(body, 'Could not delete this region.'));
      toast.success(`Deleted ${toDelete.name}`);
      setToDelete(null);
      refresh();
      summary.refresh();
    } catch (err) {
      toast.error(err.message);
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  const filterOptions = [
    { value: 'all', label: 'All', count: stats.total },
    { value: 'published', label: 'Published', count: stats.published },
    { value: 'draft', label: 'Draft', count: stats.draft },
    { value: 'hidden', label: 'Hidden', count: stats.hidden },
    { value: 'featured', label: 'Featured', count: stats.featured },
  ];
  const filtered = Boolean(q || countryId || filter !== 'all');
  const firstRow = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastRow = Math.min(total, page * PAGE_SIZE);
  const newHref = `/admin/regions/new${presetCountry ? `?country=${encodeURIComponent(presetCountry)}` : ''}`;

  return (
    <div>
      <PageHeader
        title="Regions"
        description="Trekking regions inside each country. Hidden regions stay in the admin but disappear from the website."
        actions={
          <Link href={newHref} className="admin-btn admin-btn-primary">
            <Plus className="h-4 w-4" aria-hidden /> Add region
          </Link>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Regions" value={stats.total ?? '–'} icon={MapPin} />
        <StatCard label="Published" value={stats.published ?? '–'} icon={Eye} />
        <StatCard label="Drafts" value={stats.draft ?? '–'} icon={FileEdit} />
        <StatCard label="Featured" value={stats.featured ?? '–'} icon={Star} />
      </div>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        <div className="flex w-full flex-col gap-3 sm:flex-row lg:max-w-2xl">
          <SearchInput value={query} onChange={setQuery} placeholder="Search name or slug…" className="w-full min-w-0 sm:flex-1" />
          <FilterSelect value={countryId} onChange={setCountryId} label="Filter by country" className="sm:w-52">
            <option value="">All countries</option>
            {countryList.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </FilterSelect>
        </div>
        <div className="min-w-0 lg:shrink-0">
          <SegmentedControl options={filterOptions} value={filter} onChange={setFilter} label="Filter regions" />
        </div>
      </div>

      {error && !data ? (
        <ErrorState message="We couldn't load the regions." onRetry={refresh} />
      ) : isLoading || wide === null ? (
        <Surface className="space-y-3 p-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-11 w-11" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-1/5" />
              </div>
            </div>
          ))}
        </Surface>
      ) : regions.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title={filtered ? 'No matching regions' : 'No regions yet'}
          description={
            filtered ? 'Try a different search or filter.' : 'Add your first region to group treks and tours by area.'
          }
          action={
            filtered ? (
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                  setCountryId('');
                }}
              >
                Clear filters
              </button>
            ) : (
              <Link href={newHref} className="admin-btn admin-btn-primary">
                <Plus className="h-4 w-4" aria-hidden /> Add region
              </Link>
            )
          }
        />
      ) : (
        <>
          {wide ? (
            <Surface className="overflow-hidden p-0">
              <div className="overflow-x-auto">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Region</th>
                      <th>Status</th>
                      <th className="text-right">Treks</th>
                      <th className="text-right">Tours</th>
                      <th>Visible</th>
                      <th>Featured</th>
                      <th className="text-right">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {regions.map((r) => (
                      <tr key={r.id}>
                        <td className="max-w-[22rem]">
                          <NameCell region={r} />
                        </td>
                        <td>
                          <StatusPill tone={STATUS_TONE[r.status] || 'neutral'}>{STATUS_LABEL[r.status] || r.status}</StatusPill>
                        </td>
                        <td className="text-right tabular-nums">{r.treks}</td>
                        <td className="text-right tabular-nums">{r.tours}</td>
                        <td>
                          <Switch checked={r.visible} onChange={() => toggle(r, 'visible')} label={r.visible ? 'Hide from website' : 'Show on website'} />
                        </td>
                        <td>
                          <FeaturedToggle region={r} onToggle={toggle} />
                        </td>
                        <td>
                          <RowActions region={r} onDelete={setToDelete} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Surface>
          ) : (
            <ul className="space-y-3">
              {regions.map((r) => (
                <li key={r.id} className="admin-surface p-4">
                  <div className="flex items-start justify-between gap-3">
                    <NameCell region={r} />
                    <FeaturedToggle region={r} onToggle={toggle} />
                  </div>
                  {r.summary && (
                    <p className="mt-3 line-clamp-2 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                      {r.summary}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <StatusPill tone={STATUS_TONE[r.status] || 'neutral'}>{STATUS_LABEL[r.status] || r.status}</StatusPill>
                    <StatusPill tone={r.visible ? 'success' : 'neutral'}>{r.visible ? 'Visible' : 'Hidden'}</StatusPill>
                    <StatusPill tone="accent">
                      {r.treks} {r.treks === 1 ? 'trek' : 'treks'}
                    </StatusPill>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[color:var(--admin-border)] pt-3">
                    <label className="flex items-center gap-2" style={{ fontSize: 'var(--admin-text-sm)' }}>
                      <Switch checked={r.visible} onChange={() => toggle(r, 'visible')} label={r.visible ? 'Hide from website' : 'Show on website'} />
                      {r.visible ? (
                        <Eye className="h-4 w-4 text-[color:var(--admin-fg-muted)]" aria-hidden />
                      ) : (
                        <EyeOff className="h-4 w-4 text-[color:var(--admin-fg-muted)]" aria-hidden />
                      )}
                    </label>
                    <RowActions region={r} onDelete={setToDelete} />
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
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

      <ConfirmDialog
        open={Boolean(toDelete)}
        destructive
        loading={deleting}
        title={`Delete ${toDelete?.name || 'region'}?`}
        description={
          toDelete && toDelete.treks + toDelete.tours > 0
            ? `${toDelete.name} still has ${toDelete.treks} trek(s) and ${toDelete.tours} tour(s). Move them to another region first, or hide the region instead.`
            : 'This permanently removes the region and its photo gallery. This cannot be undone.'
        }
        confirmLabel="Delete region"
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

export default function RegionsListPage() {
  return (
    <Suspense fallback={null}>
      <RegionsList />
    </Suspense>
  );
}
