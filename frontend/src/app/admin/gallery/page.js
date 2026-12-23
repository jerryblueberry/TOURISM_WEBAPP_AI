'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Images,
  Image as ImageIcon,
  LayoutGrid,
  List as ListIcon,
  Star,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Camera,
} from 'lucide-react';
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
import { CATEGORIES, ENTITY_TYPES, STATUS_LABEL, STATUS_TONE, entityTypeOf, formatDate, normalizeGallery } from './galleryMeta';

const API = '/api/gallery';
const PAGE_SIZE = 12;
const SORTS = {
  updated: { label: 'Recently updated', sort: 'updated', dir: 'desc' },
  created: { label: 'Newest first', sort: 'created', dir: 'desc' },
  title: { label: 'Title A–Z', sort: 'title', dir: 'asc' },
  images: { label: 'Most photos', sort: 'images', dir: 'desc' },
};

function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

const muted = { fontSize: 'var(--admin-text-xs)' };

function TypePill({ type }) {
  const t = entityTypeOf(type);
  const Icon = t.icon;
  return (
    <StatusPill tone={t.tone}>
      <Icon className="mr-1 h-3 w-3" aria-hidden />
      {t.label}
    </StatusPill>
  );
}

/** Where the gallery lives: the item it belongs to, linked to its public page when there is one. */
function EntityLine({ item }) {
  const name = item.entity?.name;
  if (item.entityType === 'main') return <span>Shown on the main gallery page</span>;
  if (!name) return <span className="text-[color:var(--admin-warning)]">Linked item not found</span>;
  return <span className="truncate">{name}</span>;
}

function Cover({ item, className = '' }) {
  return (
    <span className={`relative flex items-center justify-center overflow-hidden bg-[color:var(--admin-bg-muted)] text-[color:var(--admin-fg-muted)] ${className}`}>
      {item.cover?.url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.cover.url} alt={item.cover.alt || ''} loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <ImageIcon className="h-8 w-8" aria-hidden />
      )}
    </span>
  );
}

function FeaturedButton({ item, onToggle, className = '' }) {
  return (
    <button
      type="button"
      onClick={() => onToggle(item)}
      aria-pressed={item.featured}
      aria-label={item.featured ? `Remove ${item.title} from featured` : `Mark ${item.title} as featured`}
      title={item.featured ? 'Featured' : 'Mark as featured'}
      className={`flex h-8 w-8 items-center justify-center rounded-full shadow-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--admin-accent)] ${
        item.featured ? 'bg-amber-400 text-white' : 'bg-white/90 text-[color:var(--admin-fg-muted)] hover:text-amber-500'
      } ${className}`}
    >
      <Star className={`h-4 w-4 ${item.featured ? 'fill-current' : ''}`} aria-hidden />
    </button>
  );
}

/** The same four controls in every card and row so they always line up. */
function Actions({ item, onDelete }) {
  return (
    <div className="flex items-center gap-0.5">
      <Link href={`/admin/gallery/${item.id}`} className="admin-btn admin-btn-ghost admin-btn-icon" aria-label={`Open ${item.title}`} title="View photos">
        <Eye className="h-4 w-4" aria-hidden />
      </Link>
      <Link href={`/admin/gallery/${item.id}/edit`} className="admin-btn admin-btn-ghost admin-btn-icon" aria-label={`Edit ${item.title}`} title="Edit">
        <Pencil className="h-4 w-4" aria-hidden />
      </Link>
      <IconButton
        label={`Delete ${item.title}`}
        onClick={() => onDelete(item)}
        className="hover:!bg-[color:var(--admin-danger-subtle)] hover:!text-[color:var(--admin-danger)]"
      >
        <Trash2 className="h-4 w-4" aria-hidden />
      </IconButton>
    </div>
  );
}

function GalleryCard({ item, onToggleVisible, onToggleFeatured, onDelete }) {
  const live = item.status === 'PUBLISHED' && item.visible;
  return (
    <li className="admin-surface relative flex flex-col overflow-hidden p-0">
      <Link href={`/admin/gallery/${item.id}`} className="group relative block" aria-label={`Open ${item.title}`}>
        <Cover item={item} className="aspect-[4/3] w-full transition-transform duration-300 group-hover:scale-[1.02]" />
        <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-black/65 px-2 py-0.5 font-semibold text-white" style={muted}>
          <Images className="h-3 w-3" aria-hidden />
          {item.imageCount} {item.imageCount === 1 ? 'photo' : 'photos'}
        </span>
      </Link>
      <FeaturedButton item={item} onToggle={onToggleFeatured} className="absolute left-2 top-2" />
      <div className="absolute right-2 top-2">
        <TypePill type={item.entityType} />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="min-w-0">
          <Link href={`/admin/gallery/${item.id}`} className="block truncate font-semibold text-[color:var(--admin-fg)] hover:underline" title={item.title}>
            {item.title}
          </Link>
          <p className="flex min-w-0 items-center gap-1 text-[color:var(--admin-fg-muted)]" style={muted}>
            <EntityLine item={item} />
          </p>
        </div>
        <p className="line-clamp-2 min-h-[2.5rem] text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          {item.description || <span className="text-[color:var(--admin-fg-muted)]">No description</span>}
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 text-[color:var(--admin-fg-muted)]" style={muted}>
          <StatusPill tone={live ? 'success' : STATUS_TONE[item.status] || 'neutral'}>{live ? 'Live' : item.visible ? STATUS_LABEL[item.status] || item.status : 'Hidden'}</StatusPill>
          <span>{CATEGORIES[item.category] || item.category}</span>
          <span aria-hidden>·</span>
          <span>Updated {formatDate(item.updatedAt)}</span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[color:var(--admin-border)] px-3 py-2">
        <label className="flex items-center gap-2 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          <Switch checked={item.visible} onChange={() => onToggleVisible(item)} label={item.visible ? 'Hide from website' : 'Show on website'} />
          {item.visible ? 'Visible' : 'Hidden'}
        </label>
        <Actions item={item} onDelete={onDelete} />
      </div>
    </li>
  );
}

function GalleryRow({ item, onToggleVisible, onToggleFeatured, onDelete }) {
  const live = item.status === 'PUBLISHED' && item.visible;
  return (
    <tr>
      <td className="max-w-[18rem]">
        <div className="flex min-w-0 items-center gap-3">
          <Cover item={item} className="h-12 w-16 shrink-0 rounded-lg" />
          <div className="min-w-0">
            <Link href={`/admin/gallery/${item.id}`} className="block truncate font-semibold text-[color:var(--admin-fg)] hover:underline">
              {item.title}
            </Link>
            <p className="truncate text-[color:var(--admin-fg-muted)]" style={muted}>
              <EntityLine item={item} />
            </p>
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap">
        <TypePill type={item.entityType} />
      </td>
      <td className="whitespace-nowrap tabular-nums">{item.imageCount}</td>
      <td className="whitespace-nowrap text-[color:var(--admin-fg-secondary)]">{CATEGORIES[item.category] || item.category}</td>
      <td className="whitespace-nowrap">
        <StatusPill tone={live ? 'success' : STATUS_TONE[item.status] || 'neutral'}>{live ? 'Live' : item.visible ? STATUS_LABEL[item.status] || item.status : 'Hidden'}</StatusPill>
        <span className="mt-1 block text-[color:var(--admin-fg-muted)]" style={muted}>
          {formatDate(item.updatedAt)}
        </span>
      </td>
      <td>
        <Switch checked={item.visible} onChange={() => onToggleVisible(item)} label={item.visible ? 'Hide from website' : 'Show on website'} />
      </td>
      <td>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onToggleFeatured(item)}
            aria-pressed={item.featured}
            aria-label={item.featured ? `Remove ${item.title} from featured` : `Mark ${item.title} as featured`}
            title={item.featured ? 'Featured' : 'Mark as featured'}
            className={`admin-btn admin-btn-ghost admin-btn-icon ${item.featured ? '!text-amber-500' : ''}`}
          >
            <Star className={`h-4 w-4 ${item.featured ? 'fill-current' : ''}`} aria-hidden />
          </button>
          <Actions item={item} onDelete={onDelete} />
        </div>
      </td>
    </tr>
  );
}

export default function GalleryManagementPage() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('updated');
  const [view, setView] = useState('grid');
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const q = useDebounced(query.trim());

  // Remember the grid / list choice between visits
  useEffect(() => {
    const saved = window.localStorage.getItem('admin.gallery.view');
    if (saved === 'grid' || saved === 'list') setView(saved);
  }, []);
  const chooseView = (v) => {
    setView(v);
    window.localStorage.setItem('admin.gallery.view', v);
  };

  // Any filter change goes back to the first page.
  useEffect(() => setPage(1), [q, filter, type, category, sort]);

  const params = new URLSearchParams({ admin: 'true', limit: String(PAGE_SIZE), page: String(page), sort: SORTS[sort].sort, dir: SORTS[sort].dir });
  if (q) params.set('q', q);
  if (type) params.set('entityType', type);
  if (category) params.set('category', category);
  if (filter === 'published') {
    params.set('status', 'PUBLISHED');
    params.set('visible', 'true');
  }
  if (filter === 'hidden') params.set('visible', 'false');
  if (filter === 'featured') params.set('featured', 'true');
  if (filter === 'empty') params.set('hasImages', 'false');
  const listKey = `${API}?${params.toString()}`;

  const { data, error, isLoading, mutate, refresh } = useAdminData(listKey);
  const summary = useAdminData(`${API}/summary`);

  const items = useMemo(() => (data?.items || data?.data || []).map(normalizeGallery), [data]);
  const total = data?.total ?? items.length;
  const stats = summary.data?.data || {};
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  /** Saves a small change (visible / featured) and rolls the row back if the server rejects it. */
  async function patch(item, body, apply, successLabel) {
    const update = (current) => {
      const list = (current?.items || current?.data || []).map((r) => (r.id === item.id ? apply(r) : r));
      return { ...current, items: list, data: list };
    };
    try {
      await mutate(
        async (current) => {
          const res = await fetch(`${API}/${item.id}`, {
            method: 'PATCH',
            credentials: 'include',
            headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
            body: JSON.stringify(body),
          });
          if (!res.ok) {
            const out = await res.json().catch(() => ({}));
            throw new Error(describeApiError(out, 'update failed'));
          }
          return update(current);
        },
        { optimisticData: update, rollbackOnError: true, populateCache: true, revalidate: true }
      );
      summary.refresh();
      revalidatePublic({ paths: ['/gallery'] });
      if (successLabel) toast.success(successLabel);
    } catch (err) {
      toast.error(`Could not update ${item.title}: ${err.message}`);
    }
  }

  const toggleVisible = (item) => patch(item, { visible: !item.visible }, (r) => ({ ...r, visible: !item.visible }));
  const toggleFeatured = (item) =>
    patch(item, { settings: { featured: !item.featured } }, (r) => ({ ...r, featured: !item.featured, settings: { ...r.settings, featured: !item.featured } }));

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`${API}/${toDelete.id}`, { method: 'DELETE', credentials: 'include', headers: await csrfHeadersAsync() });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(describeApiError(body, 'Could not delete this gallery.'));
      toast.success(`Deleted ${toDelete.title}`);
      revalidatePublic({ paths: ['/gallery'] });
      setToDelete(null);
      // Removing the last card of a page would otherwise leave an empty page
      if (items.length === 1 && page > 1) setPage(page - 1);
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
    { value: 'published', label: 'Live', count: stats.published },
    { value: 'hidden', label: 'Hidden', count: stats.hidden },
    { value: 'featured', label: 'Featured', count: stats.featured },
    { value: 'empty', label: 'No photos', count: stats.empty },
  ];
  const filtered = Boolean(q || type || category || filter !== 'all');
  const firstRow = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastRow = Math.min(total, page * PAGE_SIZE);
  const clearFilters = () => {
    setQuery('');
    setFilter('all');
    setType('');
    setCategory('');
  };

  const handlers = { onToggleVisible: toggleVisible, onToggleFeatured: toggleFeatured, onDelete: setToDelete };

  return (
    <div>
      <PageHeader
        title="Gallery"
        description="Photo collections for countries, regions, treks, tours and guides, plus the main gallery page. Hidden collections stay here but disappear from the website."
        actions={
          <>
            <Link href="/gallery" target="_blank" rel="noopener noreferrer" className="admin-btn admin-btn-secondary">
              <ExternalLink className="h-4 w-4" aria-hidden /> View gallery page
            </Link>
            <Link href="/admin/gallery/new" className="admin-btn admin-btn-primary">
              <Plus className="h-4 w-4" aria-hidden /> New gallery
            </Link>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Galleries" value={stats.total ?? '–'} icon={Images} />
        <StatCard label="On the website" value={stats.published ?? '–'} icon={Eye} />
        <StatCard label="Photos" value={stats.photos ?? '–'} icon={Camera} />
        <StatCard label="Without photos" value={stats.empty ?? '–'} icon={EyeOff} />
      </div>

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between xl:gap-4">
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap xl:max-w-4xl xl:flex-nowrap">
          <SearchInput value={query} onChange={setQuery} placeholder="Search title or description…" className="w-full min-w-0 sm:flex-1" />
          <FilterSelect value={type} onChange={setType} label="Filter by type" className="sm:w-44">
            <option value="">All types</option>
            {Object.entries(ENTITY_TYPES).map(([value, t]) => (
              <option key={value} value={value}>
                {t.label}
                {stats.byType?.[value] != null ? ` (${stats.byType[value]})` : ''}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect value={category} onChange={setCategory} label="Filter by category" className="sm:w-44">
            <option value="">All categories</option>
            {Object.entries(CATEGORIES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect value={sort} onChange={setSort} label="Sort galleries" className="sm:w-44">
            {Object.entries(SORTS).map(([key, s]) => (
              <option key={key} value={key}>
                {s.label}
              </option>
            ))}
          </FilterSelect>
        </div>
        <div className="flex min-w-0 items-center gap-2 xl:shrink-0">
          <SegmentedControl options={filterOptions} value={filter} onChange={setFilter} label="Filter galleries" />
          <div role="group" aria-label="Layout" className="hidden shrink-0 rounded-[var(--admin-radius)] border border-[color:var(--admin-border-strong)] bg-[color:var(--admin-bg-elevated)] p-0.5 sm:flex">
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
      </div>

      {error && !data ? (
        <ErrorState message="We couldn't load the galleries." onRetry={refresh} />
      ) : isLoading ? (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <li key={i} className="admin-surface overflow-hidden p-0">
              <Skeleton className="aspect-[4/3] w-full !rounded-none" />
              <div className="space-y-2 p-4">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </li>
          ))}
        </ul>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Images}
          title={filtered ? 'No matching galleries' : 'No galleries yet'}
          description={filtered ? 'Try a different search or filter.' : 'Create a gallery to show a set of photos on the website.'}
          action={
            filtered ? (
              <button type="button" className="admin-btn admin-btn-secondary" onClick={clearFilters}>
                Clear filters
              </button>
            ) : (
              <Link href="/admin/gallery/new" className="admin-btn admin-btn-primary">
                <Plus className="h-4 w-4" aria-hidden /> New gallery
              </Link>
            )
          }
        />
      ) : (
        <>
          {/* Cards (always on phones; on larger screens when Grid is chosen) */}
          <ul className={`grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 ${view === 'list' ? 'sm:hidden' : ''}`}>
            {items.map((g) => (
              <GalleryCard key={g.id} item={g} {...handlers} />
            ))}
          </ul>

          {/* Table */}
          {view === 'list' && (
            <Surface className="hidden overflow-hidden p-0 sm:block">
              <div className="overflow-x-auto">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Gallery</th>
                      <th>Type</th>
                      <th>Photos</th>
                      <th>Category</th>
                      <th>Status</th>
                      <th>Visible</th>
                      <th>
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((g) => (
                      <GalleryRow key={g.id} item={g} {...handlers} />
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

      <ConfirmDialog
        open={Boolean(toDelete)}
        destructive
        loading={deleting}
        title={`Delete ${toDelete?.title || 'gallery'}?`}
        description={`This removes the gallery and its ${toDelete?.imageCount || 0} ${toDelete?.imageCount === 1 ? 'photo entry' : 'photo entries'} from the website. The image files themselves are not deleted. Hide it instead if you only want it off the website.`}
        confirmLabel="Delete gallery"
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
