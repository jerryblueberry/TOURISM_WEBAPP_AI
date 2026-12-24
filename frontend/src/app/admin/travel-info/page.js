'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Star, BookOpen, ExternalLink, Eye, EyeOff, FileEdit, ChevronLeft, ChevronRight } from 'lucide-react';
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
import { TRAVEL_INFO_CATEGORIES, categoryInfo } from '@/lib/travelInfoCategories';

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

function normalize(g) {
  return {
    id: g.id || g._id,
    title: g.title,
    slug: g.slug,
    category: g.category || 'general',
    summary: g.shortDescription || '',
    status: g.status || 'PUBLISHED',
    visible: Boolean(g.visible),
    featured: Boolean(g.featured),
    showInMenu: g.showInMenu !== false,
    sections: Array.isArray(g.sections) ? g.sections.length : Number(g.sections) || 0,
    french: Boolean(g.translations?.fr?.title),
    updatedAt: g.updatedAt,
  };
}

const shortDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};

function CategoryBadge({ category }) {
  const info = categoryInfo(category);
  const Icon = info.icon;
  return (
    <span
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[color:var(--admin-bg-muted)] text-[color:var(--admin-fg-muted)]"
      title={info.label}
    >
      <Icon className="h-5 w-5" aria-hidden />
    </span>
  );
}

function NameCell({ guide }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <CategoryBadge category={guide.category} />
      <div className="min-w-0">
        <p className="truncate font-semibold text-[color:var(--admin-fg)]">{guide.title}</p>
        <p className="truncate text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
          /{guide.slug}
        </p>
      </div>
    </div>
  );
}

function RowActions({ guide, onDelete }) {
  return (
    <div className="flex items-center justify-end gap-0.5">
      <Link
        href={`/travel-info/${guide.slug}`}
        target="_blank"
        rel="noreferrer"
        className="admin-btn admin-btn-ghost admin-btn-icon"
        aria-label={`View ${guide.title} on the website`}
        title="View on website"
      >
        <ExternalLink className="h-4 w-4" aria-hidden />
      </Link>
      <Link href={`/admin/travel-info/${guide.id}/edit`} className="admin-btn admin-btn-ghost admin-btn-icon" aria-label={`Edit ${guide.title}`} title="Edit">
        <Pencil className="h-4 w-4" aria-hidden />
      </Link>
      <IconButton
        label={`Delete ${guide.title}`}
        onClick={() => onDelete(guide)}
        className="hover:!bg-[color:var(--admin-danger-subtle)] hover:!text-[color:var(--admin-danger)]"
      >
        <Trash2 className="h-4 w-4" aria-hidden />
      </IconButton>
    </div>
  );
}

function FeaturedToggle({ guide, onToggle }) {
  return (
    <IconButton
      label={guide.featured ? 'Remove from featured' : 'Mark as featured'}
      aria-pressed={guide.featured}
      onClick={() => onToggle(guide, 'featured')}
    >
      <Star className={`h-4 w-4 ${guide.featured ? 'fill-[#d99a3c] text-[#d99a3c]' : 'text-[color:var(--admin-fg-muted)]'}`} aria-hidden />
    </IconButton>
  );
}

function TravelInfoList() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const q = useDebounced(query.trim());

  // Any filter change goes back to the first page.
  useEffect(() => setPage(1), [q, filter, category]);

  const params = new URLSearchParams({ admin: 'true', limit: String(PAGE_SIZE), page: String(page) });
  if (q) params.set('q', q);
  if (category) params.set('category', category);
  if (filter === 'published') params.set('status', 'PUBLISHED');
  if (filter === 'draft') params.set('status', 'DRAFT');
  if (filter === 'hidden') params.set('visible', 'false');
  if (filter === 'featured') params.set('featured', 'true');
  const listKey = `/api/travel-info?${params.toString()}`;

  const { data, error, isLoading, mutate, refresh } = useAdminData(listKey);
  const summary = useAdminData('/api/travel-info/summary');

  const guides = useMemo(() => (data?.items || data?.data || []).map(normalize), [data]);
  const total = data?.total ?? guides.length;
  const stats = summary.data?.data || {};
  const byCategory = stats.byCategory || {};
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  /** Optimistic toggle: flips instantly, rolls back if the server rejects it. */
  async function toggle(guide, field) {
    const next = !guide[field];
    const apply = (current) => {
      const list = (current?.items || current?.data || []).map((r) => ((r.id || r._id) === guide.id ? { ...r, [field]: next } : r));
      return { ...current, items: list, data: list };
    };
    try {
      await mutate(
        async (current) => {
          const res = await fetch(`/api/travel-info/${guide.id}`, {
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
      toast.error(`Could not update ${guide.title}: ${err.message}`);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/travel-info/${toDelete.id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: await csrfHeadersAsync(),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(describeApiError(body, 'Could not delete this guide.'));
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
  const filtered = Boolean(q || category || filter !== 'all');
  const firstRow = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastRow = Math.min(total, page * PAGE_SIZE);

  return (
    <div>
      <PageHeader
        title="Travel info"
        description="Visa, permits, health, packing and planning guides. Hidden guides stay in the admin but disappear from the website."
        actions={
          <Link href="/admin/travel-info/new" className="admin-btn admin-btn-primary">
            <Plus className="h-4 w-4" aria-hidden /> Add guide
          </Link>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Guides" value={stats.total ?? '–'} icon={BookOpen} />
        <StatCard label="Published" value={stats.published ?? '–'} icon={Eye} />
        <StatCard label="Drafts" value={stats.draft ?? '–'} icon={FileEdit} />
        <StatCard label="Featured" value={stats.featured ?? '–'} icon={Star} />
      </div>

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between xl:gap-4">
        <div className="flex w-full flex-col gap-3 sm:flex-row xl:max-w-2xl">
          <SearchInput value={query} onChange={setQuery} placeholder="Search title or slug…" className="w-full min-w-0 sm:flex-1" />
          <FilterSelect value={category} onChange={setCategory} label="Filter by category" className="sm:w-56">
            <option value="">All categories</option>
            {TRAVEL_INFO_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
                {byCategory[c.value] ? ` (${byCategory[c.value]})` : ''}
              </option>
            ))}
          </FilterSelect>
        </div>
        <div className="min-w-0 xl:shrink-0">
          <SegmentedControl options={filterOptions} value={filter} onChange={setFilter} label="Filter guides" />
        </div>
      </div>

      {error && !data ? (
        <ErrorState message="We couldn't load the travel guides." onRetry={refresh} />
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
      ) : guides.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={filtered ? 'No matching guides' : 'No travel guides yet'}
          description={filtered ? 'Try a different search or filter.' : 'Add your first guide, for example a visa or packing guide.'}
          action={
            filtered ? (
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                  setCategory('');
                }}
              >
                Clear filters
              </button>
            ) : (
              <Link href="/admin/travel-info/new" className="admin-btn admin-btn-primary">
                <Plus className="h-4 w-4" aria-hidden /> Add guide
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
                    <th>Guide</th>
                    <th>Status</th>
                    <th>Updated</th>
                    <th>Visible</th>
                    <th>Featured</th>
                    <th className="text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {guides.map((g) => (
                    <tr key={g.id}>
                      <td className="max-w-[20rem]">
                        <NameCell guide={g} />
                      </td>
                      <td className="whitespace-nowrap">
                        <StatusPill tone={STATUS_TONE[g.status] || 'neutral'}>{STATUS_LABEL[g.status] || g.status}</StatusPill>
                        <span className="mt-1 flex items-center gap-1.5 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                          {categoryInfo(g.category).label}
                          {g.french && (
                            <span title="French version available" className="rounded bg-[color:var(--admin-bg-muted)] px-1 font-semibold text-[color:var(--admin-fg-secondary)]">
                              FR
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="whitespace-nowrap text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                        {shortDate(g.updatedAt)}
                        <span className="block text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                          {g.sections} {g.sections === 1 ? 'section' : 'sections'}
                        </span>
                      </td>
                      <td>
                        <Switch checked={g.visible} onChange={() => toggle(g, 'visible')} label={g.visible ? 'Hide from website' : 'Show on website'} />
                      </td>
                      <td>
                        <FeaturedToggle guide={g} onToggle={toggle} />
                      </td>
                      <td>
                        <RowActions guide={g} onDelete={setToDelete} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Surface>

          {/* Mobile: cards */}
          <ul className="space-y-3 md:hidden">
            {guides.map((g) => (
              <li key={g.id} className="admin-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <NameCell guide={g} />
                  <FeaturedToggle guide={g} onToggle={toggle} />
                </div>
                {g.summary && (
                  <p className="mt-3 line-clamp-2 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                    {g.summary}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusPill tone={STATUS_TONE[g.status] || 'neutral'}>{STATUS_LABEL[g.status] || g.status}</StatusPill>
                  <StatusPill tone={g.visible ? 'success' : 'neutral'}>{g.visible ? 'Visible' : 'Hidden'}</StatusPill>
                  <StatusPill tone="accent">{categoryInfo(g.category).label}</StatusPill>
                  {g.french && <StatusPill tone="neutral">FR</StatusPill>}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[color:var(--admin-border)] pt-3">
                  <label className="flex items-center gap-2" style={{ fontSize: 'var(--admin-text-sm)' }}>
                    <Switch checked={g.visible} onChange={() => toggle(g, 'visible')} label={g.visible ? 'Hide from website' : 'Show on website'} />
                    {g.visible ? (
                      <Eye className="h-4 w-4 text-[color:var(--admin-fg-muted)]" aria-hidden />
                    ) : (
                      <EyeOff className="h-4 w-4 text-[color:var(--admin-fg-muted)]" aria-hidden />
                    )}
                  </label>
                  <RowActions guide={g} onDelete={setToDelete} />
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
        title={`Delete ${toDelete?.title || 'guide'}?`}
        description="This permanently removes the guide and its photo gallery. This cannot be undone. Hide it instead if you only want it off the website."
        confirmLabel="Delete guide"
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

export default function TravelInfoListPage() {
  return (
    <Suspense fallback={null}>
      <TravelInfoList />
    </Suspense>
  );
}
