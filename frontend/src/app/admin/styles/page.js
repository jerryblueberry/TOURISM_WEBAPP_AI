'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Star, Paintbrush, ExternalLink, Eye, EyeOff, FileEdit, Unlink, ChevronLeft, ChevronRight, Lightbulb } from 'lucide-react';
import { csrfHeadersAsync } from '@/lib/csrf';
import { revalidatePublic } from '@/lib/revalidateClient';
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
import { STYLE_CATEGORIES, STYLE_SUGGESTIONS, styleCategoryLabel, styleIcon } from '@/lib/travelStyleCategories';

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

function normalize(s) {
  return {
    id: s.id || s._id,
    name: s.name,
    slug: s.slug,
    category: s.category || 'Other',
    icon: s.icon,
    summary: s.description || '',
    status: s.status || 'PUBLISHED',
    visible: Boolean(s.visible),
    featured: Boolean(s.featured),
    showInMenu: s.showInMenu !== false,
    french: Boolean(s.translations?.fr?.name),
    updatedAt: s.updatedAt,
  };
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function UsageText({ usage }) {
  const treks = usage?.treks || 0;
  const tours = usage?.tours || 0;
  if (!treks && !tours) return <span className="text-[color:var(--admin-fg-muted)]">Not used yet</span>;
  return (
    <span>
      {treks > 0 && plural(treks, 'trek')}
      {treks > 0 && tours > 0 && <span className="text-[color:var(--admin-fg-muted)]"> · </span>}
      {tours > 0 && plural(tours, 'tour')}
    </span>
  );
}

function NameCell({ style }) {
  const Icon = styleIcon(style.icon);
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[color:var(--admin-bg-muted)] text-[color:var(--admin-fg-muted)]"
        title={styleCategoryLabel(style.category)}
      >
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="truncate font-semibold text-[color:var(--admin-fg)]">{style.name}</p>
        <p className="truncate text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
          /styles/{style.slug}
        </p>
      </div>
    </div>
  );
}

function RowActions({ style, onDelete }) {
  return (
    <div className="flex items-center justify-end gap-0.5">
      <Link
        href={`/styles/${style.slug}`}
        target="_blank"
        rel="noreferrer"
        className="admin-btn admin-btn-ghost admin-btn-icon"
        aria-label={`View ${style.name} on the website`}
        title="View on website"
      >
        <ExternalLink className="h-4 w-4" aria-hidden />
      </Link>
      <Link href={`/admin/styles/${style.id}/edit`} className="admin-btn admin-btn-ghost admin-btn-icon" aria-label={`Edit ${style.name}`} title="Edit">
        <Pencil className="h-4 w-4" aria-hidden />
      </Link>
      <IconButton
        label={`Delete ${style.name}`}
        onClick={() => onDelete(style)}
        className="hover:!bg-[color:var(--admin-danger-subtle)] hover:!text-[color:var(--admin-danger)]"
      >
        <Trash2 className="h-4 w-4" aria-hidden />
      </IconButton>
    </div>
  );
}

function FeaturedToggle({ style, onToggle }) {
  return (
    <IconButton
      label={style.featured ? 'Remove from featured' : 'Mark as featured'}
      aria-pressed={style.featured}
      onClick={() => onToggle(style, 'featured')}
    >
      <Star className={`h-4 w-4 ${style.featured ? 'fill-[#d99a3c] text-[#d99a3c]' : 'text-[color:var(--admin-fg-muted)]'}`} aria-hidden />
    </IconButton>
  );
}

/** One click from a ready-made style into the add form with the basics filled in. */
function Suggestions({ existingSlugs, existingNames }) {
  const remaining = STYLE_SUGGESTIONS.filter((s) => !existingSlugs.has(s.slug) && !existingNames.has(s.name.toLowerCase()));
  if (!remaining.length) return null;
  const groups = STYLE_CATEGORIES.map((c) => ({ ...c, items: remaining.filter((s) => s.category === c.value) })).filter((g) => g.items.length);

  return (
    <Surface className="mt-6 p-4 sm:p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[color:var(--admin-accent-subtle)] text-[color:var(--admin-accent)]">
          <Lightbulb className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h2 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-md)' }}>
            Suggested styles
          </h2>
          <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
            Common styles for a Himalayan trekking company. Pick one to start with the name, URL and category filled in, or add your own.
          </p>
        </div>
      </div>
      <div className="space-y-3">
        {groups.map((g) => (
          <div key={g.value} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <p className="w-36 shrink-0 font-medium text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              {g.label}
            </p>
            <div className="flex flex-wrap gap-2">
              {g.items.map((s) => {
                const Icon = styleIcon(s.icon);
                return (
                  <Link
                    key={s.slug}
                    href={`/admin/styles/new?template=${s.slug}`}
                    className="admin-btn admin-btn-secondary"
                    style={{ minHeight: '2rem', paddingTop: '0.25rem', paddingBottom: '0.25rem' }}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden />
                    {s.name}
                    <Plus className="h-3.5 w-3.5 text-[color:var(--admin-fg-muted)]" aria-hidden />
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Surface>
  );
}

function StylesList() {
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
  const listKey = `/api/travel-styles?${params.toString()}`;

  const { data, error, isLoading, mutate, refresh } = useAdminData(listKey);
  const summary = useAdminData('/api/travel-styles/summary');

  const styles = useMemo(() => (data?.items || data?.data || []).map(normalize), [data]);
  const total = data?.total ?? styles.length;
  const stats = summary.data?.data || {};
  const byCategory = stats.byCategory || {};
  const usage = stats.usage || {};
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const existingSlugs = useMemo(() => new Set(stats.slugs || []), [stats.slugs]);
  const existingNames = useMemo(() => new Set((stats.names || []).map((n) => String(n).toLowerCase())), [stats.names]);

  /** Optimistic toggle: flips instantly, rolls back if the server rejects it. */
  async function toggle(style, field) {
    const next = !style[field];
    const apply = (current) => {
      const list = (current?.items || current?.data || []).map((r) => ((r.id || r._id) === style.id ? { ...r, [field]: next } : r));
      return { ...current, items: list, data: list };
    };
    try {
      await mutate(
        async (current) => {
          const res = await fetch(`/api/travel-styles/${style.id}`, {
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
      revalidatePublic({ tags: ['travel-styles', 'menu'], paths: ['/travel-styles', `/styles/${style.slug}`] });
      summary.refresh();
    } catch (err) {
      toast.error(`Could not update ${style.name}: ${err.message}`);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/travel-styles/${toDelete.id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: await csrfHeadersAsync(),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(describeApiError(body, 'Could not delete this style.'));
      toast.success(`Deleted ${toDelete.name}`);
      revalidatePublic({ tags: ['travel-styles', 'menu'], paths: ['/travel-styles', `/styles/${toDelete.slug}`] });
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
  const deleteUsage = toDelete ? usage[toDelete.slug] : null;
  const deleteUsed = (deleteUsage?.treks || 0) + (deleteUsage?.tours || 0);

  return (
    <div>
      <PageHeader
        title="Styles"
        description="Travel styles group treks and tours (Peak Climbing, Cultural Tours…) and appear in the site menu. Link a trek or tour to a style from its own edit page."
        actions={
          <Link href="/admin/styles/new" className="admin-btn admin-btn-primary">
            <Plus className="h-4 w-4" aria-hidden /> Add style
          </Link>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Styles" value={stats.total ?? '–'} icon={Paintbrush} />
        <StatCard label="Published" value={stats.published ?? '–'} icon={Eye} />
        <StatCard label="Featured" value={stats.featured ?? '–'} icon={Star} />
        <StatCard label="Without treks or tours" value={stats.unused ?? '–'} icon={Unlink} />
      </div>

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between xl:gap-4">
        <div className="flex w-full flex-col gap-3 sm:flex-row xl:max-w-2xl">
          <SearchInput value={query} onChange={setQuery} placeholder="Search name or slug…" className="w-full min-w-0 sm:flex-1" />
          <FilterSelect value={category} onChange={setCategory} label="Filter by category" className="sm:w-56">
            <option value="">All categories</option>
            {STYLE_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
                {byCategory[c.value] ? ` (${byCategory[c.value]})` : ''}
              </option>
            ))}
          </FilterSelect>
        </div>
        <div className="min-w-0 xl:shrink-0">
          <SegmentedControl options={filterOptions} value={filter} onChange={setFilter} label="Filter styles" />
        </div>
      </div>

      {error && !data ? (
        <ErrorState message="We couldn't load the travel styles." onRetry={refresh} />
      ) : isLoading ? (
        <Surface className="space-y-3 p-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-11 w-11 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-1/5" />
              </div>
            </div>
          ))}
        </Surface>
      ) : styles.length === 0 ? (
        <EmptyState
          icon={Paintbrush}
          title={filtered ? 'No matching styles' : 'No travel styles yet'}
          description={filtered ? 'Try a different search or filter.' : 'Add your first style, for example Trekking & Hiking, or start from a suggestion below.'}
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
              <Link href="/admin/styles/new" className="admin-btn admin-btn-primary">
                <Plus className="h-4 w-4" aria-hidden /> Add style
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
                    <th>Style</th>
                    <th>Status</th>
                    <th>Used by</th>
                    <th>Visible</th>
                    <th>Featured</th>
                    <th className="text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {styles.map((s) => (
                    <tr key={s.id}>
                      <td className="max-w-[20rem]">
                        <NameCell style={s} />
                      </td>
                      <td className="whitespace-nowrap">
                        <StatusPill tone={STATUS_TONE[s.status] || 'neutral'}>{STATUS_LABEL[s.status] || s.status}</StatusPill>
                        <span className="mt-1 flex items-center gap-1.5 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                          {styleCategoryLabel(s.category)}
                          {!s.showInMenu && <span title="Not shown in the site menu">· no menu</span>}
                          {s.french && (
                            <span title="French version available" className="rounded bg-[color:var(--admin-bg-muted)] px-1 font-semibold text-[color:var(--admin-fg-secondary)]">
                              FR
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="whitespace-nowrap text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                        <UsageText usage={usage[s.slug]} />
                      </td>
                      <td>
                        <Switch checked={s.visible} onChange={() => toggle(s, 'visible')} label={s.visible ? 'Hide from website' : 'Show on website'} />
                      </td>
                      <td>
                        <FeaturedToggle style={s} onToggle={toggle} />
                      </td>
                      <td>
                        <RowActions style={s} onDelete={setToDelete} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Surface>

          {/* Mobile: cards */}
          <ul className="space-y-3 md:hidden">
            {styles.map((s) => (
              <li key={s.id} className="admin-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <NameCell style={s} />
                  <FeaturedToggle style={s} onToggle={toggle} />
                </div>
                {s.summary && (
                  <p className="mt-3 line-clamp-2 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                    {s.summary}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusPill tone={STATUS_TONE[s.status] || 'neutral'}>{STATUS_LABEL[s.status] || s.status}</StatusPill>
                  <StatusPill tone={s.visible ? 'success' : 'neutral'}>{s.visible ? 'Visible' : 'Hidden'}</StatusPill>
                  <StatusPill tone="accent">{styleCategoryLabel(s.category)}</StatusPill>
                  {s.french && <StatusPill tone="neutral">FR</StatusPill>}
                </div>
                <p className="mt-2 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                  <UsageText usage={usage[s.slug]} />
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-[color:var(--admin-border)] pt-3">
                  <label className="flex items-center gap-2" style={{ fontSize: 'var(--admin-text-sm)' }}>
                    <Switch checked={s.visible} onChange={() => toggle(s, 'visible')} label={s.visible ? 'Hide from website' : 'Show on website'} />
                    {s.visible ? (
                      <Eye className="h-4 w-4 text-[color:var(--admin-fg-muted)]" aria-hidden />
                    ) : (
                      <EyeOff className="h-4 w-4 text-[color:var(--admin-fg-muted)]" aria-hidden />
                    )}
                  </label>
                  <RowActions style={s} onDelete={setToDelete} />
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

      {summary.data && !filtered && <Suggestions existingSlugs={existingSlugs} existingNames={existingNames} />}

      <ConfirmDialog
        open={Boolean(toDelete)}
        destructive
        loading={deleting}
        title={`Delete ${toDelete?.name || 'style'}?`}
        description={
          deleteUsed
            ? `This permanently removes the style and its photo gallery, and unlinks it from ${[
                deleteUsage.treks && plural(deleteUsage.treks, 'trek'),
                deleteUsage.tours && plural(deleteUsage.tours, 'tour'),
              ]
                .filter(Boolean)
                .join(' and ')} (the treks and tours themselves are kept). This cannot be undone. Hide it instead if you only want it off the website.`
            : 'This permanently removes the style and its photo gallery. This cannot be undone. Hide it instead if you only want it off the website.'
        }
        confirmLabel="Delete style"
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

export default function StylesListPage() {
  return (
    <Suspense fallback={null}>
      <StylesList />
    </Suspense>
  );
}
