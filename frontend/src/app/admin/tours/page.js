'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from '@/components/SiteImage';
import { useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Star, Package, ExternalLink, Eye, EyeOff, FileEdit, ChevronLeft, ChevronRight } from 'lucide-react';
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
import { TOUR_TYPE_OPTIONS } from './form/schema';

const PAGE_SIZE = 20;

const STATUS_TONE = { PUBLISHED: 'success', DRAFT: 'warning', ARCHIVED: 'neutral', SCHEDULED: 'accent' };
const STATUS_LABEL = { PUBLISHED: 'Published', DRAFT: 'Draft', ARCHIVED: 'Archived', SCHEDULED: 'Scheduled' };
const TYPE_LABEL = Object.fromEntries(TOUR_TYPE_OPTIONS.map((t) => [t.value, t.label]));

function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function normalize(t) {
  const hero = typeof t.heroImage === 'object' ? t.heroImage?.url : t.heroImage;
  return {
    id: t.id || t._id,
    title: t.title,
    slug: t.slug,
    image: hero || t.images?.[0]?.url || '',
    type: t.type || 'tour',
    countryName: t.countryName || t.country?.name || '',
    regionName: t.regionName || t.region?.name || '',
    summary: t.description || '',
    status: t.status || 'PUBLISHED',
    visible: Boolean(t.visible),
    featured: Boolean(t.featured),
    price: t.price?.amount || 0,
    currency: t.price?.currency || 'USD',
    days: t.duration?.days || 0,
    french: Boolean(t.translations?.fr?.title),
  };
}

function Thumb({ tour, size = 44 }) {
  return (
    <span
      className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[color:var(--admin-bg-muted)] text-[color:var(--admin-fg-muted)]"
      style={{ width: size, height: size }}
    >
      {tour.image ? <Image src={tour.image} alt="" fill sizes={`${size}px`} className="object-cover" /> : <Package className="h-5 w-5" aria-hidden />}
    </span>
  );
}

function NameCell({ tour }) {
  const place = [tour.regionName, tour.countryName].filter(Boolean).join(', ');
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Thumb tour={tour} />
      <div className="min-w-0">
        <p className="truncate font-semibold text-[color:var(--admin-fg)]">{tour.title}</p>
        <p className="truncate text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
          {place ? `${place} · ` : ''}/{tour.slug}
        </p>
      </div>
    </div>
  );
}

function RowActions({ tour, onDelete }) {
  return (
    <div className="flex items-center justify-end gap-0.5">
      <Link
        href={`/tours/${tour.slug}`}
        target="_blank"
        rel="noreferrer"
        className="admin-btn admin-btn-ghost admin-btn-icon"
        aria-label={`View ${tour.title} on the website`}
        title="View on website"
      >
        <ExternalLink className="h-4 w-4" aria-hidden />
      </Link>
      <Link href={`/admin/tours/${tour.id}/edit`} className="admin-btn admin-btn-ghost admin-btn-icon" aria-label={`Edit ${tour.title}`} title="Edit">
        <Pencil className="h-4 w-4" aria-hidden />
      </Link>
      <IconButton
        label={`Delete ${tour.title}`}
        onClick={() => onDelete(tour)}
        className="hover:!bg-[color:var(--admin-danger-subtle)] hover:!text-[color:var(--admin-danger)]"
      >
        <Trash2 className="h-4 w-4" aria-hidden />
      </IconButton>
    </div>
  );
}

function FeaturedToggle({ tour, onToggle }) {
  return (
    <IconButton
      label={tour.featured ? 'Remove from featured' : 'Mark as featured'}
      aria-pressed={tour.featured}
      onClick={() => onToggle(tour, 'featured')}
    >
      <Star className={`h-4 w-4 ${tour.featured ? 'fill-[#d99a3c] text-[#d99a3c]' : 'text-[color:var(--admin-fg-muted)]'}`} aria-hidden />
    </IconButton>
  );
}

const money = (t) => (t.price > 0 ? `${t.currency} ${t.price.toLocaleString()}` : '–');
const duration = (t) => (t.days > 0 ? `${t.days} ${t.days === 1 ? 'day' : 'days'}` : '–');

function ToursList() {
  const search = useSearchParams();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [countryId, setCountryId] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const q = useDebounced(query.trim());

  const countries = useAdminData('/api/countries?admin=true&limit=100&fields=options');
  const countryList = useMemo(
    () => (countries.data?.items || countries.data?.data || []).map((c) => ({ id: c.id || c._id, name: c.name, slug: c.slug })),
    [countries.data]
  );

  // Arriving from a country: /admin/tours?country=nepal
  const presetCountry = search.get('country');
  useEffect(() => {
    if (!presetCountry || !countryList.length) return;
    const match = countryList.find((c) => c.slug === presetCountry);
    if (match) setCountryId(match.id);
  }, [presetCountry, countryList]);

  // Any filter change goes back to the first page.
  useEffect(() => setPage(1), [q, filter, countryId, type]);

  const params = new URLSearchParams({ admin: 'true', limit: String(PAGE_SIZE), page: String(page) });
  if (q) params.set('q', q);
  if (countryId) params.set('countryId', countryId);
  if (type) params.set('type', type);
  if (filter === 'published') params.set('status', 'PUBLISHED');
  if (filter === 'draft') params.set('status', 'DRAFT');
  if (filter === 'hidden') params.set('visible', 'false');
  if (filter === 'featured') params.set('featured', 'true');
  const listKey = `/api/tours?${params.toString()}`;

  const { data, error, isLoading, mutate, refresh } = useAdminData(listKey);
  const summary = useAdminData('/api/tours/summary');

  const tours = useMemo(() => (data?.items || data?.data || []).map(normalize), [data]);
  const total = data?.total ?? tours.length;
  const stats = summary.data?.data || {};
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  /** Optimistic toggle: flips instantly, rolls back if the server rejects it. */
  async function toggle(tour, field) {
    const next = !tour[field];
    const apply = (current) => {
      const list = (current?.items || current?.data || []).map((r) => ((r.id || r._id) === tour.id ? { ...r, [field]: next } : r));
      return { ...current, items: list, data: list };
    };
    try {
      await mutate(
        async (current) => {
          const res = await fetch(`/api/tours/${tour.id}`, {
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
      toast.error(`Could not update ${tour.title}: ${err.message}`);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/tours/${toDelete.id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: await csrfHeadersAsync(),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(describeApiError(body, 'Could not delete this tour.'));
      toast.success(`Deleted ${toDelete.title}`);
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
  const filtered = Boolean(q || countryId || type || filter !== 'all');
  const firstRow = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastRow = Math.min(total, page * PAGE_SIZE);
  const newHref = `/admin/tours/new${presetCountry ? `?country=${encodeURIComponent(presetCountry)}` : ''}`;

  return (
    <div>
      <PageHeader
        title="Tours & packages"
        description="Tours, packages, helicopter flights and honeymoon stays. Hidden tours stay in the admin but disappear from the website."
        actions={
          <Link href={newHref} className="admin-btn admin-btn-primary">
            <Plus className="h-4 w-4" aria-hidden /> Add tour
          </Link>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Tours" value={stats.total ?? '–'} icon={Package} />
        <StatCard label="Published" value={stats.published ?? '–'} icon={Eye} />
        <StatCard label="Drafts" value={stats.draft ?? '–'} icon={FileEdit} />
        <StatCard label="Featured" value={stats.featured ?? '–'} icon={Star} />
      </div>

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between xl:gap-4">
        <div className="flex w-full flex-col gap-3 sm:flex-row xl:max-w-3xl">
          <SearchInput value={query} onChange={setQuery} placeholder="Search title or slug…" className="w-full min-w-0 sm:flex-1" />
          <FilterSelect value={type} onChange={setType} label="Filter by type" className="sm:w-44">
            <option value="">All types</option>
            {TOUR_TYPE_OPTIONS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect value={countryId} onChange={setCountryId} label="Filter by country" className="sm:w-44">
            <option value="">All countries</option>
            {countryList.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </FilterSelect>
        </div>
        <div className="min-w-0 xl:shrink-0">
          <SegmentedControl options={filterOptions} value={filter} onChange={setFilter} label="Filter tours" />
        </div>
      </div>

      {error && !data ? (
        <ErrorState message="We couldn't load the tours." onRetry={refresh} />
      ) : isLoading ? (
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
      ) : tours.length === 0 ? (
        <EmptyState
          icon={Package}
          title={filtered ? 'No matching tours' : 'No tours yet'}
          description={filtered ? 'Try a different search or filter.' : 'Add your first tour or package to sell on the website.'}
          action={
            filtered ? (
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                  setCountryId('');
                  setType('');
                }}
              >
                Clear filters
              </button>
            ) : (
              <Link href={newHref} className="admin-btn admin-btn-primary">
                <Plus className="h-4 w-4" aria-hidden /> Add tour
              </Link>
            )
          }
        />
      ) : (
        <>
          {/* Desktop / tablet: table */}
          <Surface className="hidden overflow-hidden p-0 md:block">
            <div className="overflow-x-auto">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Tour</th>
                    <th>Status</th>
                    <th>Price</th>
                    <th>Visible</th>
                    <th>Featured</th>
                    <th className="text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {tours.map((t) => (
                    <tr key={t.id}>
                      <td className="max-w-[17rem]">
                        <NameCell tour={t} />
                      </td>
                      <td className="whitespace-nowrap">
                        <StatusPill tone={STATUS_TONE[t.status] || 'neutral'}>{STATUS_LABEL[t.status] || t.status}</StatusPill>
                        <span className="mt-1 flex items-center gap-1.5 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                          {TYPE_LABEL[t.type] || t.type}
                          {t.french && (
                            <span title="French version available" className="rounded bg-[color:var(--admin-bg-muted)] px-1 font-semibold text-[color:var(--admin-fg-secondary)]">
                              FR
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="whitespace-nowrap tabular-nums">
                        <span className="font-semibold text-[color:var(--admin-fg)]">{money(t)}</span>
                        <span className="block text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                          {duration(t) === '–' ? 'Duration not set' : duration(t)}
                        </span>
                      </td>
                      <td>
                        <Switch checked={t.visible} onChange={() => toggle(t, 'visible')} label={t.visible ? 'Hide from website' : 'Show on website'} />
                      </td>
                      <td>
                        <FeaturedToggle tour={t} onToggle={toggle} />
                      </td>
                      <td>
                        <RowActions tour={t} onDelete={setToDelete} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Surface>

          {/* Mobile: cards */}
          <ul className="space-y-3 md:hidden">
            {tours.map((t) => (
              <li key={t.id} className="admin-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <NameCell tour={t} />
                  <FeaturedToggle tour={t} onToggle={toggle} />
                </div>
                {t.summary && (
                  <p className="mt-3 line-clamp-2 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                    {t.summary}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusPill tone={STATUS_TONE[t.status] || 'neutral'}>{STATUS_LABEL[t.status] || t.status}</StatusPill>
                  <StatusPill tone={t.visible ? 'success' : 'neutral'}>{t.visible ? 'Visible' : 'Hidden'}</StatusPill>
                  <StatusPill tone="accent">{TYPE_LABEL[t.type] || t.type}</StatusPill>
                  {t.price > 0 && <StatusPill tone="neutral">From {money(t)}</StatusPill>}
                  {t.days > 0 && <StatusPill tone="neutral">{duration(t)}</StatusPill>}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[color:var(--admin-border)] pt-3">
                  <label className="flex items-center gap-2" style={{ fontSize: 'var(--admin-text-sm)' }}>
                    <Switch checked={t.visible} onChange={() => toggle(t, 'visible')} label={t.visible ? 'Hide from website' : 'Show on website'} />
                    {t.visible ? (
                      <Eye className="h-4 w-4 text-[color:var(--admin-fg-muted)]" aria-hidden />
                    ) : (
                      <EyeOff className="h-4 w-4 text-[color:var(--admin-fg-muted)]" aria-hidden />
                    )}
                  </label>
                  <RowActions tour={t} onDelete={setToDelete} />
                </div>
              </li>
            ))}
          </ul>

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
        title={`Delete ${toDelete?.title || 'tour'}?`}
        description="This permanently removes the tour and its photo gallery. This cannot be undone. Hide it instead if you only want it off the website."
        confirmLabel="Delete tour"
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

export default function ToursListPage() {
  return (
    <Suspense fallback={null}>
      <ToursList />
    </Suspense>
  );
}
