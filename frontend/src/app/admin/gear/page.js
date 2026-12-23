'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Shirt, Eye, EyeOff, AlertTriangle, ClipboardList, ChevronLeft, ChevronRight } from 'lucide-react';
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

const PAGE_SIZE = 20;
/** Keep in step with LOW_STOCK_AT in backend/src/modules/rentals/gear.admin.js */
const LOW_STOCK_AT = 3;

const API = '/api/rentals/admin/gear';

const CATEGORIES = {
  CLOTHING: 'Clothing',
  SLEEPING: 'Sleeping',
  FOOTWEAR: 'Footwear',
  TREKKING: 'Trekking',
  CLIMBING: 'Climbing',
  ACCESSORY: 'Accessories',
};
const STATUS_TONE = { PUBLISHED: 'success', DRAFT: 'warning', ARCHIVED: 'neutral', SCHEDULED: 'accent' };
const STATUS_LABEL = { PUBLISHED: 'Published', DRAFT: 'Draft', ARCHIVED: 'Archived', SCHEDULED: 'Scheduled' };
const SORTS = {
  order: { label: 'Catalog order', sort: 'order', dir: 'asc' },
  updated: { label: 'Recently updated', sort: 'updated', dir: 'desc' },
  title: { label: 'Name A–Z', sort: 'title', dir: 'asc' },
  rate: { label: 'Rate, low to high', sort: 'rate', dir: 'asc' },
  stock: { label: 'Stock, low to high', sort: 'stock', dir: 'asc' },
};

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
    id: g.id,
    title: g.title,
    slug: g.slug,
    category: g.category,
    image: g.imageUrl || '',
    rate: Number(g.dailyRate) || 0,
    deposit: Number(g.deposit) || 0,
    currency: g.currency || 'USD',
    stock: Number(g.stockQty) || 0,
    sizes: Array.isArray(g.sizes) ? g.sizes : [],
    status: g.status || 'PUBLISHED',
    visible: Boolean(g.visible),
    requests: g._count?.lines ?? 0,
  };
}

const money = (g, n) => `${g.currency} ${Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

function Thumb({ item, size = 44 }) {
  return (
    <span
      className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[color:var(--admin-bg-muted)] text-[color:var(--admin-fg-muted)]"
      style={{ width: size, height: size }}
    >
      {item.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.image} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <Shirt className="h-5 w-5" aria-hidden />
      )}
    </span>
  );
}

function NameCell({ item }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Thumb item={item} />
      <div className="min-w-0">
        <Link href={`/admin/gear/${item.id}/edit`} className="block truncate font-semibold text-[color:var(--admin-fg)] hover:underline">
          {item.title}
        </Link>
        <p className="truncate text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
          {CATEGORIES[item.category] || item.category} · /{item.slug}
        </p>
      </div>
    </div>
  );
}

function StockPill({ stock }) {
  if (stock <= 0) return <StatusPill tone="danger">Out of stock</StatusPill>;
  if (stock <= LOW_STOCK_AT) return <StatusPill tone="warning">{stock} left</StatusPill>;
  return <StatusPill tone="neutral">{stock} in stock</StatusPill>;
}

function RowActions({ item, onDelete }) {
  return (
    <div className="flex items-center justify-end gap-0.5">
      <Link href={`/admin/gear/${item.id}/edit`} className="admin-btn admin-btn-ghost admin-btn-icon" aria-label={`Edit ${item.title}`} title="Edit">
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

export default function GearCatalogPage() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [category, setCategory] = useState('');
  const [stock, setStock] = useState('');
  const [sort, setSort] = useState('order');
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const q = useDebounced(query.trim());

  // Any filter change goes back to the first page.
  useEffect(() => setPage(1), [q, filter, category, stock, sort]);

  const params = new URLSearchParams({ limit: String(PAGE_SIZE), page: String(page), sort: SORTS[sort].sort, dir: SORTS[sort].dir });
  if (q) params.set('q', q);
  if (category) params.set('category', category);
  if (stock) params.set('stock', stock);
  if (filter === 'published') {
    params.set('status', 'PUBLISHED');
    params.set('visible', 'true');
  }
  if (filter === 'draft') params.set('status', 'DRAFT');
  if (filter === 'hidden') params.set('visible', 'false');
  const listKey = `${API}?${params.toString()}`;

  const { data, error, isLoading, mutate, refresh } = useAdminData(listKey);
  const summary = useAdminData(`${API}/summary`);

  const items = useMemo(() => (data?.items || data?.data || []).map(normalize), [data]);
  const total = data?.total ?? items.length;
  const stats = summary.data?.data || {};
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  /** Optimistic visibility switch: flips instantly, rolls back if the server rejects it. Only `visible` is sent. */
  async function toggleVisible(item) {
    const next = !item.visible;
    const apply = (current) => {
      const list = (current?.items || current?.data || []).map((r) => (r.id === item.id ? { ...r, visible: next } : r));
      return { ...current, items: list, data: list };
    };
    try {
      await mutate(
        async (current) => {
          const res = await fetch(`${API}/${item.id}`, {
            method: 'PATCH',
            credentials: 'include',
            headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ visible: next }),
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
      revalidatePublic({ paths: ['/resources/gear'] });
    } catch (err) {
      toast.error(`Could not update ${item.title}: ${err.message}`);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`${API}/${toDelete.id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: await csrfHeadersAsync(),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(describeApiError(body, 'Could not delete this item.'));
      toast.success(body.archived ? `${toDelete.title} has rental history, so it was archived and hidden` : `Deleted ${toDelete.title}`);
      revalidatePublic({ paths: ['/resources/gear'] });
      setToDelete(null);
      // Removing the last row of a page would otherwise leave an empty page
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
    { value: 'published', label: 'Published', count: stats.published },
    { value: 'draft', label: 'Draft', count: stats.draft },
    { value: 'hidden', label: 'Hidden', count: stats.hidden },
  ];
  const filtered = Boolean(q || category || stock || filter !== 'all');
  const firstRow = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastRow = Math.min(total, page * PAGE_SIZE);
  const needsStock = (stats.lowStock ?? 0) + (stats.outOfStock ?? 0);

  return (
    <div>
      <PageHeader
        title="Gear catalog"
        description="Trek rental items with their daily rate and stock. Hidden items stay here but disappear from the rental page."
        actions={
          <>
            <Link href="/admin/rentals" className="admin-btn admin-btn-secondary">
              <ClipboardList className="h-4 w-4" aria-hidden /> Rental requests
            </Link>
            <Link href="/admin/gear/new" className="admin-btn admin-btn-primary">
              <Plus className="h-4 w-4" aria-hidden /> New item
            </Link>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Items" value={stats.total ?? '–'} icon={Shirt} />
        <StatCard label="On the website" value={stats.published ?? '–'} icon={Eye} />
        <StatCard label="Hidden" value={stats.hidden ?? '–'} icon={EyeOff} />
        <StatCard label="Low or out of stock" value={summary.data ? needsStock : '–'} icon={AlertTriangle} />
      </div>

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between xl:gap-4">
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap xl:max-w-4xl xl:flex-nowrap">
          <SearchInput value={query} onChange={setQuery} placeholder="Search name, slug or description…" className="w-full min-w-0 sm:flex-1" />
          <FilterSelect value={category} onChange={setCategory} label="Filter by category" className="sm:w-40">
            <option value="">All categories</option>
            {Object.entries(CATEGORIES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
                {stats.byCategory?.[value] != null ? ` (${stats.byCategory[value]})` : ''}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect value={stock} onChange={setStock} label="Filter by stock" className="sm:w-40">
            <option value="">Any stock</option>
            <option value="low">Low stock</option>
            <option value="out">Out of stock</option>
          </FilterSelect>
          <FilterSelect value={sort} onChange={setSort} label="Sort gear" className="sm:w-48">
            {Object.entries(SORTS).map(([key, s]) => (
              <option key={key} value={key}>
                {s.label}
              </option>
            ))}
          </FilterSelect>
        </div>
        <div className="min-w-0 xl:shrink-0">
          <SegmentedControl options={filterOptions} value={filter} onChange={setFilter} label="Filter gear" />
        </div>
      </div>

      {error && !data ? (
        <ErrorState message="We couldn't load the gear catalog." onRetry={refresh} />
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
      ) : items.length === 0 ? (
        <EmptyState
          icon={Shirt}
          title={filtered ? 'No matching gear' : 'No gear yet'}
          description={filtered ? 'Try a different search or filter.' : 'Add your first rental item to show it on the website.'}
          action={
            filtered ? (
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                  setCategory('');
                  setStock('');
                }}
              >
                Clear filters
              </button>
            ) : (
              <Link href="/admin/gear/new" className="admin-btn admin-btn-primary">
                <Plus className="h-4 w-4" aria-hidden /> New item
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
                    <th>Item</th>
                    <th>Status</th>
                    <th>Rate</th>
                    <th>Stock</th>
                    <th>Visibility</th>
                    <th className="text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((g) => (
                    <tr key={g.id}>
                      <td className="max-w-[16rem]">
                        <NameCell item={g} />
                      </td>
                      <td className="whitespace-nowrap">
                        <StatusPill tone={STATUS_TONE[g.status] || 'neutral'}>{STATUS_LABEL[g.status] || g.status}</StatusPill>
                        {g.sizes.length > 0 && (
                          <span
                            title={`Sizes ${g.sizes.join(', ')}`}
                            className="mt-1 block text-[color:var(--admin-fg-muted)]"
                            style={{ fontSize: 'var(--admin-text-xs)' }}
                          >
                            {g.sizes.length} {g.sizes.length === 1 ? 'size' : 'sizes'}
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap tabular-nums">
                        <span className="font-semibold text-[color:var(--admin-fg)]">{money(g, g.rate)}</span>
                        <span className="text-[color:var(--admin-fg-muted)]"> /day</span>
                        <span className="block text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                          {g.deposit > 0 ? `${money(g, g.deposit)} deposit` : 'No deposit'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap">
                        <StockPill stock={g.stock} />
                      </td>
                      <td>
                        <Switch checked={g.visible} onChange={() => toggleVisible(g)} label={g.visible ? 'Hide from website' : 'Show on website'} />
                      </td>
                      <td>
                        <RowActions item={g} onDelete={setToDelete} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Surface>

          {/* Mobile: cards */}
          <ul className="space-y-3 md:hidden">
            {items.map((g) => (
              <li key={g.id} className="admin-surface p-4">
                <NameCell item={g} />
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusPill tone={STATUS_TONE[g.status] || 'neutral'}>{STATUS_LABEL[g.status] || g.status}</StatusPill>
                  <StatusPill tone={g.visible ? 'success' : 'neutral'}>{g.visible ? 'Visible' : 'Hidden'}</StatusPill>
                  <StockPill stock={g.stock} />
                  <StatusPill tone="neutral">
                    {money(g, g.rate)} /day
                  </StatusPill>
                  {g.deposit > 0 && <StatusPill tone="neutral">{money(g, g.deposit)} deposit</StatusPill>}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[color:var(--admin-border)] pt-3">
                  <label className="flex items-center gap-2" style={{ fontSize: 'var(--admin-text-sm)' }}>
                    <Switch checked={g.visible} onChange={() => toggleVisible(g)} label={g.visible ? 'Hide from website' : 'Show on website'} />
                    {g.visible ? (
                      <Eye className="h-4 w-4 text-[color:var(--admin-fg-muted)]" aria-hidden />
                    ) : (
                      <EyeOff className="h-4 w-4 text-[color:var(--admin-fg-muted)]" aria-hidden />
                    )}
                  </label>
                  <RowActions item={g} onDelete={setToDelete} />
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
        title={`Delete ${toDelete?.title || 'item'}?`}
        description={
          toDelete?.requests
            ? `${toDelete.title} appears in ${toDelete.requests} rental ${toDelete.requests === 1 ? 'request' : 'requests'}, so it will be archived and hidden instead of deleted to keep that history.`
            : 'This permanently removes the item from the catalog. This cannot be undone. Hide it instead if you only want it off the website.'
        }
        confirmLabel={toDelete?.requests ? 'Archive item' : 'Delete item'}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
