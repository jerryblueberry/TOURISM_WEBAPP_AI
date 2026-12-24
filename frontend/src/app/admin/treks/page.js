'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from '@/components/SiteImage';
import toast from 'react-hot-toast';
import {
  Plus,
  Pencil,
  Trash2,
  Star,
  Mountain,
  ExternalLink,
  Eye,
  EyeOff,
  FileEdit,
  Route,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { csrfHeadersAsync } from '@/lib/csrf';
import { revalidatePublic } from '@/lib/revalidateClient';
import { trekPublicPath } from '@/lib/trekPaths';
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
import { DIFFICULTY_OPTIONS, DIFFICULTY_LABEL } from './form/schema';

const PAGE_SIZE = 20;

const STATUS_TONE = { PUBLISHED: 'success', DRAFT: 'warning', ARCHIVED: 'neutral', SCHEDULED: 'accent' };
const STATUS_LABEL = { PUBLISHED: 'Published', DRAFT: 'Draft', ARCHIVED: 'Archived', SCHEDULED: 'Scheduled' };
const SORTS = {
  updated: { label: 'Recently updated', sort: 'updated', dir: 'desc' },
  title: { label: 'Title A–Z', sort: 'title', dir: 'asc' },
  price: { label: 'Price, low to high', sort: 'price', dir: 'asc' },
  days: { label: 'Duration, short to long', sort: 'days', dir: 'asc' },
};

function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function normalize(t) {
  const fr = t.translations?.fr;
  return {
    id: t.id || t._id,
    title: t.title,
    slug: t.slug,
    image: t.featuredImage || (Array.isArray(t.gallery) ? t.gallery[0] : '') || '',
    countryName: t.country?.name || t.countryName || '',
    regionName: t.region?.name || t.regionName || '',
    difficulty: t.difficulty || '',
    days: t.durationDays || 0,
    price: t.priceFrom || 0,
    currency: t.currency || 'USD',
    status: t.status || 'PUBLISHED',
    visible: Boolean(t.visible),
    featured: Boolean(t.featured),
    french: Boolean(fr?.title || fr?.shortDescription),
    itineraryDays: t._count?.itineraryDays ?? 0,
    path: trekPublicPath(t),
  };
}

function Thumb({ trek, size = 44 }) {
  return (
    <span
      className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[color:var(--admin-bg-muted)] text-[color:var(--admin-fg-muted)]"
      style={{ width: size, height: size }}
    >
      {trek.image ? <Image src={trek.image} alt="" fill sizes={`${size}px`} className="object-cover" /> : <Mountain className="h-5 w-5" aria-hidden />}
    </span>
  );
}

function NameCell({ trek }) {
  const place = [trek.regionName, trek.countryName].filter(Boolean).join(', ');
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Thumb trek={trek} />
      <div className="min-w-0">
        <Link href={`/admin/treks/${trek.id}/edit`} className="block truncate font-semibold text-[color:var(--admin-fg)] hover:underline">
          {trek.title}
        </Link>
        <p className="truncate text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
          {place ? `${place} · ` : ''}/{trek.slug}
        </p>
      </div>
    </div>
  );
}

function RowActions({ trek, onDelete }) {
  return (
    <div className="flex items-center justify-end gap-0.5">
      {trek.path && (
        <Link
          href={trek.path}
          target="_blank"
          rel="noreferrer"
          className="admin-btn admin-btn-ghost admin-btn-icon"
          aria-label={`View ${trek.title} on the website`}
          title="View on website"
        >
          <ExternalLink className="h-4 w-4" aria-hidden />
        </Link>
      )}
      <Link href={`/admin/treks/${trek.id}/edit`} className="admin-btn admin-btn-ghost admin-btn-icon" aria-label={`Edit ${trek.title}`} title="Edit">
        <Pencil className="h-4 w-4" aria-hidden />
      </Link>
      <IconButton
        label={`Delete ${trek.title}`}
        onClick={() => onDelete(trek)}
        className="hover:!bg-[color:var(--admin-danger-subtle)] hover:!text-[color:var(--admin-danger)]"
      >
        <Trash2 className="h-4 w-4" aria-hidden />
      </IconButton>
    </div>
  );
}

function FeaturedToggle({ trek, onToggle }) {
  return (
    <IconButton
      label={trek.featured ? 'Remove from featured' : 'Mark as featured'}
      aria-pressed={trek.featured}
      onClick={() => onToggle(trek, 'featured')}
    >
      <Star className={`h-4 w-4 ${trek.featured ? 'fill-[#d99a3c] text-[#d99a3c]' : 'text-[color:var(--admin-fg-muted)]'}`} aria-hidden />
    </IconButton>
  );
}

const money = (t) => (t.price > 0 ? `${t.currency} ${t.price.toLocaleString()}` : '–');
const duration = (t) => (t.days > 0 ? `${t.days} ${t.days === 1 ? 'day' : 'days'}` : '–');

/** Itinerary progress: a trek with no days cannot be sold, so it is flagged. */
function ItineraryLink({ trek }) {
  return (
    <Link
      href={`/admin/treks/${trek.id}/itinerary`}
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-semibold ${
        trek.itineraryDays
          ? 'bg-[color:var(--admin-bg-muted)] text-[color:var(--admin-fg-secondary)]'
          : 'bg-[color:var(--admin-warning-subtle)] text-[color:var(--admin-warning)]'
      }`}
      style={{ fontSize: 'var(--admin-text-xs)' }}
    >
      <Route className="h-3 w-3" aria-hidden />
      {trek.itineraryDays ? `${trek.itineraryDays} ${trek.itineraryDays === 1 ? 'day' : 'days'}` : 'Add itinerary'}
    </Link>
  );
}

export default function TreksListPage() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [countryId, setCountryId] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [sort, setSort] = useState('updated');
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const q = useDebounced(query.trim());

  const countries = useAdminData('/api/countries?admin=true&limit=100&fields=options');
  const countryList = useMemo(
    () => (countries.data?.items || countries.data?.data || []).map((c) => ({ id: c.id || c._id, name: c.name })),
    [countries.data]
  );

  // Any filter change goes back to the first page.
  useEffect(() => setPage(1), [q, filter, countryId, difficulty, sort]);

  const params = new URLSearchParams({ admin: 'true', limit: String(PAGE_SIZE), page: String(page), sort: SORTS[sort].sort, dir: SORTS[sort].dir });
  if (q) params.set('q', q);
  if (countryId) params.set('countryId', countryId);
  if (difficulty) params.set('difficulty', difficulty);
  if (filter === 'published') params.set('status', 'PUBLISHED');
  if (filter === 'draft') params.set('status', 'DRAFT');
  if (filter === 'hidden') params.set('visible', 'false');
  if (filter === 'featured') params.set('featured', 'true');
  const listKey = `/api/treks?${params.toString()}`;

  const { data, error, isLoading, mutate, refresh } = useAdminData(listKey);
  const summary = useAdminData('/api/treks/summary');

  const treks = useMemo(() => (data?.items || data?.data || []).map(normalize), [data]);
  const total = data?.total ?? treks.length;
  const stats = summary.data?.data || {};
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  /** Optimistic toggle: flips instantly, rolls back if the server rejects it. */
  async function toggle(trek, field) {
    const next = !trek[field];
    const apply = (current) => {
      const list = (current?.items || current?.data || []).map((r) => ((r.id || r._id) === trek.id ? { ...r, [field]: next } : r));
      return { ...current, items: list, data: list };
    };
    try {
      await mutate(
        async (current) => {
          const res = await fetch(`/api/treks/${trek.id}`, {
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
      revalidatePublic({ tags: ['treks', 'menu'], paths: ['/treks', ...(trek.path ? [trek.path] : [])] });
    } catch (err) {
      toast.error(`Could not update ${trek.title}: ${err.message}`);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/treks/${toDelete.id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: await csrfHeadersAsync(),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(describeApiError(body, 'Could not delete this trek.'));
      toast.success(`Deleted ${toDelete.title}`);
      revalidatePublic({ tags: ['treks', 'menu'], paths: ['/treks', ...(toDelete.path ? [toDelete.path] : [])] });
      setToDelete(null);
      // Deleting the last row of a page would otherwise leave an empty page
      if (treks.length === 1 && page > 1) setPage(page - 1);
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
  const filtered = Boolean(q || countryId || difficulty || filter !== 'all');
  const firstRow = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastRow = Math.min(total, page * PAGE_SIZE);

  return (
    <div>
      <PageHeader
        title="Treks"
        description="Trekking packages with their itinerary, photos and French version. Hidden treks stay in the admin but disappear from the website."
        actions={
          <Link href="/admin/treks/new" className="admin-btn admin-btn-primary">
            <Plus className="h-4 w-4" aria-hidden /> Add trek
          </Link>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Treks" value={stats.total ?? '–'} icon={Mountain} />
        <StatCard label="Published" value={stats.published ?? '–'} icon={Eye} />
        <StatCard label="Drafts" value={stats.draft ?? '–'} icon={FileEdit} />
        <StatCard label="Without itinerary" value={stats.withoutItinerary ?? '–'} icon={Route} />
      </div>

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between xl:gap-4">
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap xl:max-w-4xl xl:flex-nowrap">
          <SearchInput value={query} onChange={setQuery} placeholder="Search title, slug or region…" className="w-full min-w-0 sm:flex-1" />
          <FilterSelect value={countryId} onChange={setCountryId} label="Filter by country" className="sm:w-40">
            <option value="">All countries</option>
            {countryList.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect value={difficulty} onChange={setDifficulty} label="Filter by difficulty" className="sm:w-40">
            <option value="">All difficulties</option>
            {DIFFICULTY_OPTIONS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect value={sort} onChange={setSort} label="Sort treks" className="sm:w-48">
            {Object.entries(SORTS).map(([key, s]) => (
              <option key={key} value={key}>
                {s.label}
              </option>
            ))}
          </FilterSelect>
        </div>
        <div className="min-w-0 xl:shrink-0">
          <SegmentedControl options={filterOptions} value={filter} onChange={setFilter} label="Filter treks" />
        </div>
      </div>

      {error && !data ? (
        <ErrorState message="We couldn't load the treks." onRetry={refresh} />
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
      ) : treks.length === 0 ? (
        <EmptyState
          icon={Mountain}
          title={filtered ? 'No matching treks' : 'No treks yet'}
          description={filtered ? 'Try a different search or filter.' : 'Add your first trek to show it on the website.'}
          action={
            filtered ? (
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                  setCountryId('');
                  setDifficulty('');
                }}
              >
                Clear filters
              </button>
            ) : (
              <Link href="/admin/treks/new" className="admin-btn admin-btn-primary">
                <Plus className="h-4 w-4" aria-hidden /> Add trek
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
                    <th>Trek</th>
                    <th>Status</th>
                    <th>Price</th>
                    <th>Itinerary</th>
                    <th>Visibility</th>
                    <th className="text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {treks.map((t) => (
                    <tr key={t.id}>
                      <td className="max-w-[15rem]">
                        <NameCell trek={t} />
                      </td>
                      <td className="whitespace-nowrap">
                        <StatusPill tone={STATUS_TONE[t.status] || 'neutral'}>{STATUS_LABEL[t.status] || t.status}</StatusPill>
                        <span className="mt-1 flex items-center gap-1.5 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                          {DIFFICULTY_LABEL[t.difficulty] || 'No difficulty'}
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
                      <td className="whitespace-nowrap">
                        <ItineraryLink trek={t} />
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          <Switch checked={t.visible} onChange={() => toggle(t, 'visible')} label={t.visible ? 'Hide from website' : 'Show on website'} />
                          <FeaturedToggle trek={t} onToggle={toggle} />
                        </div>
                      </td>
                      <td>
                        <RowActions trek={t} onDelete={setToDelete} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Surface>

          {/* Mobile: cards */}
          <ul className="space-y-3 md:hidden">
            {treks.map((t) => (
              <li key={t.id} className="admin-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <NameCell trek={t} />
                  <FeaturedToggle trek={t} onToggle={toggle} />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusPill tone={STATUS_TONE[t.status] || 'neutral'}>{STATUS_LABEL[t.status] || t.status}</StatusPill>
                  <StatusPill tone={t.visible ? 'success' : 'neutral'}>{t.visible ? 'Visible' : 'Hidden'}</StatusPill>
                  {t.difficulty && <StatusPill tone="accent">{DIFFICULTY_LABEL[t.difficulty] || t.difficulty}</StatusPill>}
                  {t.price > 0 && <StatusPill tone="neutral">From {money(t)}</StatusPill>}
                  {t.days > 0 && <StatusPill tone="neutral">{duration(t)}</StatusPill>}
                  {t.french && <StatusPill tone="neutral">FR</StatusPill>}
                  <ItineraryLink trek={t} />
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
                  <RowActions trek={t} onDelete={setToDelete} />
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
        title={`Delete ${toDelete?.title || 'trek'}?`}
        description="This permanently removes the trek with its itinerary, questions, reviews and photo gallery. Customer inquiries are kept. This cannot be undone. Hide it instead if you only want it off the website."
        confirmLabel="Delete trek"
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
