'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from '@/components/SiteImage';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Star, Globe, ExternalLink, MapPin, Eye, EyeOff } from 'lucide-react';
import { listFromResponse } from '@/lib/apiClient';
import { csrfHeadersAsync } from '@/lib/csrf';
import useAdminData from '@/hooks/useAdminData';
import {
  PageHeader,
  Surface,
  EmptyState,
  ErrorState,
  StatusPill,
  Skeleton,
  StatCard,
  SearchInput,
  SegmentedControl,
  Switch,
  IconButton,
  ConfirmDialog,
} from '@/components/admin/ui';

const API = '/api/countries?admin=true&limit=100';

function normalize(c) {
  const content = c.content && typeof c.content === 'object' ? c.content : {};
  return {
    id: c.id || c._id,
    name: c.name,
    slug: c.slug,
    code: c.code || '',
    currency: c.currency || content.currency || '',
    flag: c.flag || content.flag || '',
    image: c.image || '',
    description: c.description || content.shortDescription || content.description || '',
    visible: Boolean(c.visible),
    featured: Boolean(c.featured),
    regions: c.totalRegions ?? c.stats?.regions ?? 0,
  };
}

function Thumb({ country, size = 44 }) {
  return (
    <span
      className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[color:var(--admin-bg-muted)] text-[color:var(--admin-fg-muted)]"
      style={{ width: size, height: size }}
    >
      {country.image ? (
        <Image src={country.image} alt="" fill sizes={`${size}px`} className="object-cover" />
      ) : (
        <Globe className="h-5 w-5" aria-hidden />
      )}
    </span>
  );
}

function NameCell({ country }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Thumb country={country} />
      <div className="min-w-0">
        <p className="truncate font-semibold text-[color:var(--admin-fg)]">
          {country.name} {country.flag && <span aria-hidden>{country.flag}</span>}
        </p>
        <p className="truncate text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
          /{country.slug}
          {country.code ? ` · ${country.code}` : ''}
          {country.currency ? ` · ${country.currency}` : ''}
        </p>
      </div>
    </div>
  );
}

function RowActions({ country, onDelete, showRegions = false }) {
  return (
    <div className="flex items-center justify-end gap-0.5">
      {showRegions && (
        <Link
          href={`/admin/regions?country=${country.slug}`}
          className="admin-btn admin-btn-ghost admin-btn-sm"
          title="Manage this country's regions"
        >
          <MapPin className="h-3.5 w-3.5" aria-hidden /> Regions
        </Link>
      )}
      <Link
        href={`/${country.slug}`}
        target="_blank"
        rel="noreferrer"
        className="admin-btn admin-btn-ghost admin-btn-icon"
        aria-label={`View ${country.name} on the website`}
        title="View on website"
      >
        <ExternalLink className="h-4 w-4" aria-hidden />
      </Link>
      <Link
        href={`/admin/countries/${country.id}/edit`}
        className="admin-btn admin-btn-ghost admin-btn-icon"
        aria-label={`Edit ${country.name}`}
        title="Edit"
      >
        <Pencil className="h-4 w-4" aria-hidden />
      </Link>
      <IconButton label={`Delete ${country.name}`} onClick={() => onDelete(country)} className="hover:!bg-[color:var(--admin-danger-subtle)] hover:!text-[color:var(--admin-danger)]">
        <Trash2 className="h-4 w-4" aria-hidden />
      </IconButton>
    </div>
  );
}

function FeaturedToggle({ country, onToggle }) {
  return (
    <IconButton
      label={country.featured ? 'Remove from featured' : 'Mark as featured'}
      aria-pressed={country.featured}
      onClick={() => onToggle(country, 'featured')}
    >
      <Star
        className={`h-4 w-4 ${country.featured ? 'fill-[#d99a3c] text-[#d99a3c]' : 'text-[color:var(--admin-fg-muted)]'}`}
        aria-hidden
      />
    </IconButton>
  );
}

export default function CountriesListPage() {
  const { data, error, isLoading, mutate, refresh } = useAdminData(API);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const countries = useMemo(() => listFromResponse(data || {}).map(normalize), [data]);

  const counts = useMemo(
    () => ({
      all: countries.length,
      visible: countries.filter((c) => c.visible).length,
      hidden: countries.filter((c) => !c.visible).length,
      featured: countries.filter((c) => c.featured).length,
      regions: countries.reduce((n, c) => n + c.regions, 0),
    }),
    [countries]
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return countries.filter((c) => {
      if (filter === 'visible' && !c.visible) return false;
      if (filter === 'hidden' && c.visible) return false;
      if (filter === 'featured' && !c.featured) return false;
      if (!q) return true;
      return [c.name, c.slug, c.code, c.currency].some((v) => String(v).toLowerCase().includes(q));
    });
  }, [countries, query, filter]);

  /** Optimistic toggle: UI flips instantly, rolls back if the server rejects it. */
  async function toggle(country, field) {
    const next = !country[field];
    const apply = (current) => {
      const list = listFromResponse(current || {}).map((c) =>
        (c.id || c._id) === country.id ? { ...c, [field]: next } : c
      );
      return { ...current, items: list, data: list };
    };

    try {
      await mutate(
        async (current) => {
          const res = await fetch(`/api/countries/${country.id}`, {
            method: 'PATCH',
            credentials: 'include',
            headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ [field]: next }),
          });
          if (!res.ok) throw new Error('update failed');
          return apply(current);
        },
        { optimisticData: apply, rollbackOnError: true, populateCache: true, revalidate: true }
      );
    } catch {
      toast.error(`Could not update ${country.name}`);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/countries/${toDelete.id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: await csrfHeadersAsync(),
      });
      if (!res.ok) throw new Error();
      toast.success(`Deleted ${toDelete.name}`);
      setToDelete(null);
      refresh();
    } catch {
      toast.error('Could not delete this country. It may still have regions.');
    } finally {
      setDeleting(false);
    }
  }

  const filterOptions = [
    { value: 'all', label: 'All', count: counts.all },
    { value: 'visible', label: 'Visible', count: counts.visible },
    { value: 'hidden', label: 'Hidden', count: counts.hidden },
    { value: 'featured', label: 'Featured', count: counts.featured },
  ];

  return (
    <div>
      <PageHeader
        title="Countries"
        description="Destinations shown on the website. Hidden countries stay in the admin but disappear from the public site."
        actions={
          <Link href="/admin/countries/new" className="admin-btn admin-btn-primary">
            <Plus className="h-4 w-4" aria-hidden /> Add country
          </Link>
        }
      />

      {/* Stats */}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Countries" value={counts.all} icon={Globe} />
        <StatCard label="Visible on site" value={counts.visible} icon={Eye} />
        <StatCard label="Featured" value={counts.featured} icon={Star} />
        <StatCard label="Regions" value={counts.regions} icon={MapPin} />
      </div>

      {/* Toolbar */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search name, slug, code…"
          className="w-full sm:max-w-md sm:flex-1"
        />
        <div className="min-w-0 sm:shrink-0">
          <SegmentedControl options={filterOptions} value={filter} onChange={setFilter} label="Filter countries" />
        </div>
      </div>

      {error && !data ? (
        <ErrorState message="We couldn't load the countries." onRetry={refresh} />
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
      ) : countries.length === 0 ? (
        <EmptyState
          icon={Globe}
          title="No countries yet"
          description="Add your first destination country to start building regions and treks."
          action={
            <Link href="/admin/countries/new" className="admin-btn admin-btn-primary">
              <Plus className="h-4 w-4" aria-hidden /> Add country
            </Link>
          }
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Globe}
          title="No matching countries"
          description="Try a different search or filter."
          action={
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
            >
              Clear filters
            </button>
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
                    <th>Country</th>
                    <th className="text-right">Regions</th>
                    <th>Visible</th>
                    <th>Featured</th>
                    <th className="text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((c) => (
                    <tr key={c.id}>
                      <td className="max-w-[22rem]">
                        <NameCell country={c} />
                      </td>
                      <td className="text-right">
                        <Link
                          href={`/admin/regions?country=${c.slug}`}
                          className="inline-flex items-center gap-1 font-semibold tabular-nums text-[color:var(--admin-accent)] hover:underline"
                          title={`Manage ${c.name} regions`}
                        >
                          {c.regions}
                        </Link>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <Switch checked={c.visible} onChange={() => toggle(c, 'visible')} label={c.visible ? 'Hide from website' : 'Show on website'} />
                          <span className="hidden text-[color:var(--admin-fg-muted)] xl:inline" style={{ fontSize: 'var(--admin-text-xs)' }}>
                            {c.visible ? 'Visible' : 'Hidden'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <FeaturedToggle country={c} onToggle={toggle} />
                      </td>
                      <td>
                        <RowActions country={c} onDelete={setToDelete} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Surface>

          {/* Mobile: cards */}
          <ul className="space-y-3 md:hidden">
            {rows.map((c) => (
              <li key={c.id} className="admin-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <NameCell country={c} />
                  <FeaturedToggle country={c} onToggle={toggle} />
                </div>
                {c.description && (
                  <p className="mt-3 line-clamp-2 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                    {c.description}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusPill tone={c.visible ? 'success' : 'neutral'}>{c.visible ? 'Visible' : 'Hidden'}</StatusPill>
                  <StatusPill tone="accent">{c.regions} {c.regions === 1 ? 'region' : 'regions'}</StatusPill>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[color:var(--admin-border)] pt-3">
                  <label className="flex items-center gap-2" style={{ fontSize: 'var(--admin-text-sm)' }}>
                    <Switch checked={c.visible} onChange={() => toggle(c, 'visible')} label={c.visible ? 'Hide from website' : 'Show on website'} />
                    {c.visible ? <Eye className="h-4 w-4 text-[color:var(--admin-fg-muted)]" /> : <EyeOff className="h-4 w-4 text-[color:var(--admin-fg-muted)]" />}
                  </label>
                  <RowActions country={c} onDelete={setToDelete} showRegions />
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-3 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
            Showing {rows.length} of {countries.length}
          </p>
        </>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        destructive
        loading={deleting}
        title={`Delete ${toDelete?.name || 'country'}?`}
        description="This permanently removes the country. Regions and treks linked to it may stop appearing on the website. This cannot be undone."
        confirmLabel="Delete country"
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
