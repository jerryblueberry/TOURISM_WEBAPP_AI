'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  Plus,
  Pencil,
  Trash2,
  Star,
  Newspaper,
  ExternalLink,
  Eye,
  EyeOff,
  FileEdit,
  CalendarClock,
  Clock,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { analyzeSeo, BLOG_CATEGORIES, blogCategoryLabel } from '@tourism/shared';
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

const STATUS_TONE = { PUBLISHED: 'success', DRAFT: 'warning', ARCHIVED: 'neutral', SCHEDULED: 'accent' };
const STATUS_LABEL = { PUBLISHED: 'Published', DRAFT: 'Draft', ARCHIVED: 'Archived', SCHEDULED: 'Scheduled' };
const SORTS = {
  updated: { label: 'Recently updated', sort: 'updated', dir: 'desc' },
  published: { label: 'Newest published', sort: 'published', dir: 'desc' },
  title: { label: 'Title A–Z', sort: 'title', dir: 'asc' },
};

function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function normalize(p) {
  // The server sends the score with the list; older answers are scored here
  const seo = typeof p.seoScore === 'number' ? null : analyzeSeo(p);
  return {
    id: p.id || p._id,
    title: p.title,
    slug: p.slug,
    category: p.category || '',
    image: p.featuredImage || '',
    status: p.status || 'DRAFT',
    visible: Boolean(p.visible),
    featured: Boolean(p.featured),
    french: Boolean(p.translations?.fr?.title),
    minutes: p.readingMinutes || 1,
    publishedAt: p.publishedAt,
    updatedAt: p.updatedAt,
    seoScore: p.seoScore ?? seo.score,
  };
}

const shortDate = (iso, withTime = false) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}) });
};

function Thumb({ post, size = 44 }) {
  return (
    <span
      className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[color:var(--admin-bg-muted)] text-[color:var(--admin-fg-muted)]"
      style={{ width: size, height: size }}
    >
      {post.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.image} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <Newspaper className="h-5 w-5" aria-hidden />
      )}
    </span>
  );
}

function NameCell({ post }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Thumb post={post} />
      <div className="min-w-0">
        <Link href={`/admin/blog/${post.id}/edit`} className="block truncate font-semibold text-[color:var(--admin-fg)] hover:underline">
          {post.title}
        </Link>
        <p className="truncate text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
          {blogCategoryLabel(post.category)} · /{post.slug}
        </p>
      </div>
    </div>
  );
}

function SeoPill({ score }) {
  const tone = score >= 80 ? 'success' : score >= 55 ? 'warning' : 'danger';
  return (
    <span title="SEO score: how well the post is set up for search. Open the SEO tab for tips.">
      <StatusPill tone={tone}>SEO {score}</StatusPill>
    </span>
  );
}

function RowActions({ post, onDelete }) {
  const live = post.status === 'PUBLISHED' && post.visible;
  return (
    <div className="flex items-center justify-end gap-0.5">
      {live && (
        <Link href={`/blog/${post.slug}`} target="_blank" rel="noreferrer" className="admin-btn admin-btn-ghost admin-btn-icon" aria-label={`View ${post.title} on the website`} title="View on website">
          <ExternalLink className="h-4 w-4" aria-hidden />
        </Link>
      )}
      <Link href={`/admin/blog/${post.id}/edit`} className="admin-btn admin-btn-ghost admin-btn-icon" aria-label={`Edit ${post.title}`} title="Edit">
        <Pencil className="h-4 w-4" aria-hidden />
      </Link>
      <IconButton
        label={`Delete ${post.title}`}
        onClick={() => onDelete(post)}
        className="hover:!bg-[color:var(--admin-danger-subtle)] hover:!text-[color:var(--admin-danger)]"
      >
        <Trash2 className="h-4 w-4" aria-hidden />
      </IconButton>
    </div>
  );
}

function FeaturedToggle({ post, onToggle }) {
  return (
    <IconButton label={post.featured ? 'Remove from featured' : 'Mark as featured'} aria-pressed={post.featured} onClick={() => onToggle(post, 'featured')}>
      <Star className={`h-4 w-4 ${post.featured ? 'fill-[#d99a3c] text-[#d99a3c]' : 'text-[color:var(--admin-fg-muted)]'}`} aria-hidden />
    </IconButton>
  );
}

/** "Published 3 Dec 2026" / "Goes live 3 Jan 2027, 08:00" / "Updated …" */
function WhenLine({ post }) {
  if (post.status === 'SCHEDULED' && post.publishedAt) return <>Goes live {shortDate(post.publishedAt, true)}</>;
  if (post.status === 'PUBLISHED' && post.publishedAt) return <>Published {shortDate(post.publishedAt)}</>;
  return <>Updated {shortDate(post.updatedAt)}</>;
}

function BlogList() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('updated');
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const q = useDebounced(query.trim());

  // Any filter change goes back to the first page.
  useEffect(() => setPage(1), [q, filter, category, sort]);

  const params = new URLSearchParams({ admin: 'true', limit: String(PAGE_SIZE), page: String(page), sort: SORTS[sort].sort, dir: SORTS[sort].dir });
  if (q) params.set('q', q);
  if (category) params.set('category', category);
  if (filter === 'published') params.set('status', 'PUBLISHED');
  if (filter === 'draft') params.set('status', 'DRAFT');
  if (filter === 'scheduled') params.set('status', 'SCHEDULED');
  if (filter === 'hidden') params.set('visible', 'false');
  if (filter === 'featured') params.set('featured', 'true');
  const listKey = `/api/blog?${params.toString()}`;

  const { data, error, isLoading, mutate, refresh } = useAdminData(listKey);
  const summary = useAdminData('/api/blog/summary');

  const posts = useMemo(() => (data?.items || data?.data || []).map(normalize), [data]);
  const total = data?.total ?? posts.length;
  const stats = summary.data?.data || {};
  const byCategory = stats.byCategory || {};
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  /** Optimistic toggle: flips instantly, rolls back if the server rejects it. */
  async function toggle(post, field) {
    const next = !post[field];
    const apply = (current) => {
      const list = (current?.items || current?.data || []).map((r) => ((r.id || r._id) === post.id ? { ...r, [field]: next } : r));
      return { ...current, items: list, data: list };
    };
    try {
      await mutate(
        async (current) => {
          const res = await fetch(`/api/blog/${post.id}`, {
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
      revalidatePublic({ tags: ['blog', 'menu'], paths: ['/blog', `/blog/${post.slug}`] });
    } catch (err) {
      toast.error(`Could not update ${post.title}: ${err.message}`);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/blog/${toDelete.id}`, { method: 'DELETE', credentials: 'include', headers: await csrfHeadersAsync() });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(describeApiError(body, 'Could not delete this post.'));
      toast.success(`Deleted ${toDelete.title}`);
      revalidatePublic({ tags: ['blog', 'menu'], paths: ['/blog', `/blog/${toDelete.slug}`] });
      setToDelete(null);
      // Deleting the last row of a page would otherwise leave an empty page
      if (posts.length === 1 && page > 1) setPage(page - 1);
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
    { value: 'scheduled', label: 'Scheduled', count: stats.scheduled },
    { value: 'hidden', label: 'Hidden', count: stats.hidden },
    { value: 'featured', label: 'Featured', count: stats.featured },
  ];
  const filtered = Boolean(q || category || filter !== 'all');
  const firstRow = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastRow = Math.min(total, page * PAGE_SIZE);

  return (
    <div>
      <PageHeader
        title="Blog"
        description="Travel stories, guides and tips. Each post has an English and French version, and search settings are suggested automatically."
        actions={
          <Link href="/admin/blog/new" className="admin-btn admin-btn-primary">
            <Plus className="h-4 w-4" aria-hidden /> New post
          </Link>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Posts" value={stats.total ?? '–'} icon={Newspaper} />
        <StatCard label="Published" value={stats.published ?? '–'} icon={Eye} />
        <StatCard label="Drafts" value={stats.draft ?? '–'} icon={FileEdit} />
        <StatCard label="Scheduled" value={stats.scheduled ?? '–'} icon={CalendarClock} />
      </div>

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between xl:gap-4">
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap xl:max-w-3xl xl:flex-nowrap">
          <SearchInput value={query} onChange={setQuery} placeholder="Search title, slug or author…" className="w-full min-w-0 sm:flex-1" />
          <FilterSelect value={category} onChange={setCategory} label="Filter by category" className="sm:w-48">
            <option value="">All categories</option>
            {BLOG_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
                {byCategory[c.value] ? ` (${byCategory[c.value]})` : ''}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect value={sort} onChange={setSort} label="Sort posts" className="sm:w-48">
            {Object.entries(SORTS).map(([key, s]) => (
              <option key={key} value={key}>
                {s.label}
              </option>
            ))}
          </FilterSelect>
        </div>
        <div className="min-w-0 xl:shrink-0">
          <SegmentedControl options={filterOptions} value={filter} onChange={setFilter} label="Filter posts" />
        </div>
      </div>

      {error && !data ? (
        <ErrorState message="We couldn't load the blog posts." onRetry={refresh} />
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
      ) : posts.length === 0 ? (
        <EmptyState
          icon={Newspaper}
          title={filtered ? 'No matching posts' : 'No blog posts yet'}
          description={filtered ? 'Try a different search or filter.' : 'Write your first post to share trekking stories, guides and tips.'}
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
              <Link href="/admin/blog/new" className="admin-btn admin-btn-primary">
                <Plus className="h-4 w-4" aria-hidden /> New post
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
                    <th>Post</th>
                    <th>Status</th>
                    <th>SEO</th>
                    <th>Visibility</th>
                    <th className="text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {posts.map((p) => (
                    <tr key={p.id}>
                      <td className="max-w-[18rem]">
                        <NameCell post={p} />
                      </td>
                      <td className="whitespace-nowrap">
                        <StatusPill tone={STATUS_TONE[p.status] || 'neutral'}>{STATUS_LABEL[p.status] || p.status}</StatusPill>
                        <span className="mt-1 flex items-center gap-1.5 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                          <WhenLine post={p} />
                          {p.french && (
                            <span title="French version available" className="rounded bg-[color:var(--admin-bg-muted)] px-1 font-semibold text-[color:var(--admin-fg-secondary)]">
                              FR
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="whitespace-nowrap">
                        <SeoPill score={p.seoScore} />
                        <span className="mt-1 flex items-center gap-1 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                          <Clock className="h-3 w-3" aria-hidden /> {p.minutes} min read
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          <Switch checked={p.visible} onChange={() => toggle(p, 'visible')} label={p.visible ? 'Hide from website' : 'Show on website'} />
                          <FeaturedToggle post={p} onToggle={toggle} />
                        </div>
                      </td>
                      <td>
                        <RowActions post={p} onDelete={setToDelete} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Surface>

          {/* Mobile: cards */}
          <ul className="space-y-3 md:hidden">
            {posts.map((p) => (
              <li key={p.id} className="admin-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <NameCell post={p} />
                  <FeaturedToggle post={p} onToggle={toggle} />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusPill tone={STATUS_TONE[p.status] || 'neutral'}>{STATUS_LABEL[p.status] || p.status}</StatusPill>
                  <StatusPill tone={p.visible ? 'success' : 'neutral'}>{p.visible ? 'Visible' : 'Hidden'}</StatusPill>
                  <SeoPill score={p.seoScore} />
                  <StatusPill tone="neutral">{p.minutes} min read</StatusPill>
                  {p.french && <StatusPill tone="neutral">FR</StatusPill>}
                </div>
                <p className="mt-2 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                  <WhenLine post={p} />
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-[color:var(--admin-border)] pt-3">
                  <label className="flex items-center gap-2" style={{ fontSize: 'var(--admin-text-sm)' }}>
                    <Switch checked={p.visible} onChange={() => toggle(p, 'visible')} label={p.visible ? 'Hide from website' : 'Show on website'} />
                    {p.visible ? <Eye className="h-4 w-4 text-[color:var(--admin-fg-muted)]" aria-hidden /> : <EyeOff className="h-4 w-4 text-[color:var(--admin-fg-muted)]" aria-hidden />}
                  </label>
                  <RowActions post={p} onDelete={setToDelete} />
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
        title={`Delete ${toDelete?.title || 'post'}?`}
        description="This permanently removes the post, including its French version. This cannot be undone. Set it to Draft or hide it instead if you only want it off the website."
        confirmLabel="Delete post"
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

export default function BlogAdminPage() {
  return (
    <Suspense fallback={null}>
      <BlogList />
    </Suspense>
  );
}
