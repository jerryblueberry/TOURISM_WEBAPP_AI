'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { ArrowUp, ArrowDown, Pencil, Star, Sparkles, Layers, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { csrfHeadersAsync } from '@/lib/csrf';
import useAdminData from '@/hooks/useAdminData';
import { describeApiError } from '@/hooks/useEntityGallery';
import { STYLE_CATEGORIES } from '@/lib/travelStyleCategories';
import {
  PageHeader,
  Breadcrumb,
  Surface,
  EmptyState,
  ErrorState,
  Skeleton,
  StatCard,
  StatusPill,
  Switch,
  IconButton,
  Button,
} from '@/components/admin/ui';

const API = '/api/menu/admin/styles';
const labelOf = (value) => STYLE_CATEGORIES.find((c) => c.value === value)?.label || value;

/** Styles grouped by category, each group sorted by its `order`. */
function group(styles, categoryOrder) {
  const map = new Map();
  for (const s of styles) {
    if (!map.has(s.category)) map.set(s.category, []);
    map.get(s.category).push(s);
  }
  for (const list of map.values()) list.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  const names = [...map.keys()];
  const rank = (c) => {
    const i = categoryOrder.indexOf(c);
    return i === -1 ? 1000 + STYLE_CATEGORIES.findIndex((x) => x.value === c) : i;
  };
  return names.sort((a, b) => rank(a) - rank(b)).map((category) => ({ category, styles: map.get(category) }));
}

/** Rewrites `order` as 1..n following the given arrays. */
const renumber = (groups) => groups.flatMap((g) => g.styles.map((s, i) => ({ ...s, order: i + 1 })));

function Preview({ groups }) {
  const shown = groups
    .map((g) => ({ ...g, styles: g.styles.filter((s) => s.showInMenu && s.visible && s.status === 'PUBLISHED') }))
    .filter((g) => g.styles.length);
  return (
    <Surface className="!p-0 overflow-hidden">
      <div className="border-b border-[color:var(--admin-border)] px-4 py-2.5">
        <p className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          How the dropdown will read
        </p>
        <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
          Only published styles that are switched on appear.
        </p>
      </div>
      {shown.length === 0 ? (
        <p className="px-4 py-6 text-center text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          Nothing will appear in the Travel Styles dropdown.
        </p>
      ) : (
        <div className="grid gap-x-4 gap-y-4 bg-[color:var(--admin-bg-muted)]/60 p-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((g) => (
            <div key={g.category} className="min-w-0">
              <p className="mb-1.5 border-b border-[color:var(--admin-border)] pb-1 font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                {labelOf(g.category)}
              </p>
              <ul className="space-y-1">
                {g.styles.map((s) => (
                  <li key={s.id} className="flex items-center gap-1.5 truncate text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                    {s.featured && <Star className="h-3 w-3 shrink-0 fill-[color:var(--admin-warning)] text-[color:var(--admin-warning)]" aria-label="Featured" />}
                    <span className="truncate">{s.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </Surface>
  );
}

function StyleRow({ style, index, count, onMove, onChange }) {
  const published = style.visible && style.status === 'PUBLISHED';
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 sm:px-4">
      <div className={`min-w-0 flex-1 basis-44 ${style.showInMenu && published ? '' : 'opacity-60'}`}>
        <p className="flex flex-wrap items-center gap-2 font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          <span className="truncate">{style.name}</span>
          {!published && <StatusPill tone="warning">{style.status === 'PUBLISHED' ? 'Hidden on site' : 'Not published'}</StatusPill>}
        </p>
        <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
          {style.treks} {style.treks === 1 ? 'trek' : 'treks'}
        </p>
      </div>

      <div className="ml-auto flex flex-wrap items-center justify-end gap-x-2 gap-y-1">
        <select
          aria-label={`Category for ${style.name}`}
          className="admin-input !h-8 !w-auto !py-0 !pr-8"
          value={style.category}
          onChange={(e) => onChange(style.id, { category: e.target.value })}
        >
          {STYLE_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
        <IconButton
          label={style.featured ? `Remove ${style.name} from featured` : `Mark ${style.name} as featured`}
          aria-pressed={style.featured}
          onClick={() => onChange(style.id, { featured: !style.featured })}
        >
          <Star className={`h-4 w-4 ${style.featured ? 'fill-[color:var(--admin-warning)] text-[color:var(--admin-warning)]' : ''}`} />
        </IconButton>
        <Switch checked={style.showInMenu} onChange={(v) => onChange(style.id, { showInMenu: v })} label={style.showInMenu ? `Hide ${style.name} from the menu` : `Show ${style.name} in the menu`} />
        <IconButton label={`Move ${style.name} up`} disabled={index === 0} onClick={() => onMove(style, -1)}>
          <ArrowUp className="h-4 w-4" />
        </IconButton>
        <IconButton label={`Move ${style.name} down`} disabled={index === count - 1} onClick={() => onMove(style, 1)}>
          <ArrowDown className="h-4 w-4" />
        </IconButton>
        <Link href={`/admin/styles/${style.id}/edit`} aria-label={`Edit ${style.name}`} title="Edit style" className="admin-btn admin-btn-ghost admin-btn-icon">
          <Pencil className="h-4 w-4" />
        </Link>
      </div>
    </li>
  );
}

export default function MenuStylesPage() {
  const { data, error, isLoading, refresh, mutate } = useAdminData(API, { revalidateOnFocus: false });
  const server = data?.data;

  const [styles, setStyles] = useState(null);
  const [categoryOrder, setCategoryOrder] = useState([]);
  const [saving, setSaving] = useState(false);
  const baseline = useRef('');

  const snapshot = (list, order) => JSON.stringify([order, list.map((s) => [s.id, s.category, s.order, s.featured, s.showInMenu])]);

  useEffect(() => {
    if (!server) return;
    const groups = group(server.styles, server.categoryOrder || []);
    const list = renumber(groups);
    const order = groups.map((g) => g.category);
    setStyles(list);
    setCategoryOrder(order);
    baseline.current = snapshot(list, order);
  }, [server]);

  const groups = useMemo(() => (styles ? group(styles, categoryOrder) : []), [styles, categoryOrder]);
  const dirty = styles ? snapshot(styles, groups.map((g) => g.category)) !== baseline.current : false;

  // Warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return undefined;
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const stats = useMemo(() => {
    const list = styles || [];
    return {
      total: list.length,
      shown: list.filter((s) => s.showInMenu && s.visible && s.status === 'PUBLISHED').length,
      featured: list.filter((s) => s.featured).length,
      categories: groups.length,
    };
  }, [styles, groups]);

  const change = (id, patch) => {
    const target = styles.find((s) => s.id === id);
    let next = styles.map((s) => (s.id === id ? { ...s, ...patch } : s));
    if (patch.category && patch.category !== target.category) {
      // Lands at the end of its new category
      const end = Math.max(0, ...styles.filter((s) => s.category === patch.category).map((s) => s.order));
      next = next.map((s) => (s.id === id ? { ...s, order: end + 1 } : s));
      setCategoryOrder(group(next, categoryOrder).map((g) => g.category));
    }
    setStyles(next);
  };

  const moveStyle = (style, dir) => {
    setStyles((list) => {
      const g = group(list, categoryOrder).find((x) => x.category === style.category);
      const i = g.styles.findIndex((s) => s.id === style.id);
      const j = i + dir;
      if (j < 0 || j >= g.styles.length) return list;
      const ids = g.styles.map((s) => s.id);
      [ids[i], ids[j]] = [ids[j], ids[i]];
      const pos = new Map(ids.map((id, k) => [id, k + 1]));
      return list.map((s) => (pos.has(s.id) ? { ...s, order: pos.get(s.id) } : s));
    });
  };

  const moveCategory = (index, dir) => {
    const names = groups.map((g) => g.category);
    const j = index + dir;
    if (j < 0 || j >= names.length) return;
    [names[index], names[j]] = [names[j], names[index]];
    setCategoryOrder(names);
  };

  function reset() {
    if (!server) return;
    const g = group(server.styles, server.categoryOrder || []);
    setStyles(renumber(g));
    setCategoryOrder(g.map((x) => x.category));
  }

  async function save() {
    setSaving(true);
    try {
      const ordered = groups.map((g) => g.category);
      const body = {
        categoryOrder: ordered,
        styles: ordered.flatMap((c) =>
          group(styles, ordered)
            .find((g) => g.category === c)
            .styles.map((s, i) => ({ id: s.id, category: s.category, order: i + 1, featured: s.featured, showInMenu: s.showInMenu }))
        ),
      };
      const res = await fetch(API, {
        method: 'PUT',
        credentials: 'include',
        headers: await csrfHeadersAsync({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(body),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(describeApiError(out, 'Could not save the layout'));
      toast.success('Travel styles menu saved');
      await mutate();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        breadcrumb={<Breadcrumb items={[{ label: 'Menu', href: '/admin/menu' }, { label: 'Travel styles' }]} />}
        title="Organize travel styles"
        description="Choose which styles appear in the Travel Styles dropdown, which column each sits in, and the order of both. Create or edit the styles themselves in Styles."
        actions={
          <Link href="/admin/styles" className="admin-btn admin-btn-secondary">
            <Layers className="h-4 w-4" aria-hidden />
            Manage styles
          </Link>
        }
      />

      {error && !server ? (
        <ErrorState message={error.message || 'Could not load travel styles.'} onRetry={refresh} />
      ) : isLoading || !styles ? (
        <div className="space-y-4" aria-busy="true">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-[72px]" />
            ))}
          </div>
          <Skeleton className="h-64" />
        </div>
      ) : styles.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No travel styles yet"
          description="Add your first style, then come back here to arrange the menu."
          action={
            <Link href="/admin/styles/new" className="admin-btn admin-btn-primary">
              Add travel style
            </Link>
          }
        />
      ) : (
        <div className="space-y-5 pb-2">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Styles" value={stats.total} icon={Sparkles} />
            <StatCard label="Shown in menu" value={stats.shown} icon={Eye} />
            <StatCard label="Hidden from menu" value={stats.total - stats.shown} icon={EyeOff} />
            <StatCard label="Columns (categories)" value={stats.categories} icon={Layers} />
          </div>

          <Preview groups={groups} />

          <div className="space-y-4">
            {groups.map((g, gi) => (
              <Surface key={g.category} className="!p-0 overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--admin-border)] bg-[color:var(--admin-bg-muted)]/50 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <h2 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
                      {labelOf(g.category)}
                    </h2>
                    <span className="text-[color:var(--admin-fg-muted)] tabular-nums" style={{ fontSize: 'var(--admin-text-xs)' }}>
                      {g.styles.length} {g.styles.length === 1 ? 'style' : 'styles'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="mr-1 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                      Column {gi + 1}
                    </span>
                    <IconButton label={`Move ${labelOf(g.category)} earlier`} disabled={gi === 0} onClick={() => moveCategory(gi, -1)}>
                      <ArrowUp className="h-4 w-4" />
                    </IconButton>
                    <IconButton label={`Move ${labelOf(g.category)} later`} disabled={gi === groups.length - 1} onClick={() => moveCategory(gi, 1)}>
                      <ArrowDown className="h-4 w-4" />
                    </IconButton>
                  </div>
                </div>
                <ul className="divide-y divide-[color:var(--admin-border)]">
                  {g.styles.map((s, i) => (
                    <StyleRow key={s.id} style={s} index={i} count={g.styles.length} onMove={moveStyle} onChange={change} />
                  ))}
                </ul>
              </Surface>
            ))}
          </div>

          <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex items-center justify-between gap-3 border-t border-[color:var(--admin-border)] bg-[color:var(--admin-bg)] px-4 py-3 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
            <p className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              {dirty ? 'You have unsaved changes.' : 'Everything is saved.'}
            </p>
            <div className="flex items-center gap-2">
              <Button variant="secondary" disabled={!dirty || saving} onClick={reset}>
                <RotateCcw className="h-4 w-4" aria-hidden />
                Discard
              </Button>
              <Button disabled={!dirty} loading={saving} onClick={save}>
                Save layout
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
