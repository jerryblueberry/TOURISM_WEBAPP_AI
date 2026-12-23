'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Plus, ExternalLink, ChevronDown, Menu as MenuIcon, Eye, EyeOff, ListTree, Sparkles, RotateCcw } from 'lucide-react';
import { csrfHeadersAsync } from '@/lib/csrf';
import useAdminData from '@/hooks/useAdminData';
import { describeApiError } from '@/hooks/useEntityGallery';
import {
  PageHeader,
  Surface,
  ErrorState,
  Skeleton,
  StatCard,
  ConfirmDialog,
  Button,
} from '@/components/admin/ui';
import MenuSectionRow from './MenuSectionRow';
import MenuItemDialog from './MenuItemDialog';

const API = '/api/menu/admin';

async function call(path, method, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    credentials: 'include',
    headers: await csrfHeadersAsync(body ? { 'Content-Type': 'application/json' } : {}),
    body: body ? JSON.stringify(body) : undefined,
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(describeApiError(out, 'Something went wrong'));
  return out;
}

function Preview({ sections }) {
  const shown = sections.filter((s) => s.visible);
  return (
    <Surface className="!p-0 overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-[color:var(--admin-border)] px-4 py-2.5">
        <p className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          Preview of the top bar
        </p>
        <Link href="/" target="_blank" className="inline-flex items-center gap-1 text-[color:var(--admin-accent)] hover:underline" style={{ fontSize: 'var(--admin-text-xs)' }}>
          Open the website <ExternalLink className="h-3 w-3" aria-hidden />
        </Link>
      </div>
      <div className="overflow-x-auto bg-[color:var(--admin-bg-muted)]/60 px-4 py-4">
        {shown.length === 0 ? (
          <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
            Every section is hidden, so the website bar will fall back to the defaults.
          </p>
        ) : (
          <ol className="flex min-w-max items-center gap-1 rounded-full border border-[color:var(--admin-border)] bg-[color:var(--admin-bg-elevated)] px-2 py-1.5">
            {shown.map((s) => {
              const dropdown = s.auto || s.acceptsLinks;
              return (
                <li key={s.id} className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                  {s.title}
                  {dropdown && <ChevronDown className="h-3.5 w-3.5 text-[color:var(--admin-fg-muted)]" aria-hidden />}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </Surface>
  );
}

export default function MenuAdminPage() {
  const { data, error, isLoading, refresh, mutate } = useAdminData(`${API}/tree`, { revalidateOnFocus: true });
  const tree = data?.data;
  const sections = useMemo(() => tree?.sections || [], [tree]);

  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState(null); // { mode, item?, parent? }
  const [confirm, setConfirm] = useState(null); // { item, parent? }
  const [deleting, setDeleting] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const limits = tree?.limits || { sections: 12, links: 30 };

  /** Applies a local change straight away, saves it, and reloads the truth if the save fails. */
  const optimistic = useCallback(
    async (nextSections, request, successMessage) => {
      setBusy(true);
      mutate({ ...data, data: { ...tree, sections: nextSections } }, false);
      try {
        await request();
        if (successMessage) toast.success(successMessage);
        await mutate();
      } catch (e) {
        toast.error(e.message);
        await mutate();
      } finally {
        setBusy(false);
      }
    },
    [data, tree, mutate]
  );

  const swap = (list, from, dir) => {
    const to = from + dir;
    if (to < 0 || to >= list.length) return null;
    const next = list.slice();
    [next[from], next[to]] = [next[to], next[from]];
    return next;
  };

  const moveSection = (from, dir) => {
    const next = swap(sections, from, dir);
    if (!next) return;
    optimistic(next, () => call('/reorder', 'POST', { parentId: null, ids: next.map((s) => s.id) }));
  };

  const toggleSection = (section, visible) =>
    optimistic(
      sections.map((s) => (s.id === section.id ? { ...s, visible } : s)),
      () => call(`/items/${section.id}`, 'PATCH', { visible })
    );

  const moveLink = (section, from, dir) => {
    const next = swap(section.children, from, dir);
    if (!next) return;
    optimistic(
      sections.map((s) => (s.id === section.id ? { ...s, children: next } : s)),
      () => call('/reorder', 'POST', { parentId: section.id, ids: next.map((c) => c.id) })
    );
  };

  const toggleLink = (section, link, visible) =>
    optimistic(
      sections.map((s) => (s.id === section.id ? { ...s, children: s.children.map((c) => (c.id === link.id ? { ...c, visible } : c)) } : s)),
      () => call(`/items/${link.id}`, 'PATCH', { visible })
    );

  async function remove() {
    if (!confirm) return;
    setDeleting(true);
    try {
      await call(`/items/${confirm.item.id}`, 'DELETE');
      toast.success(`${confirm.item.title} removed`);
      setConfirm(null);
      await mutate();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setDeleting(false);
    }
  }

  async function restore() {
    setRestoring(true);
    try {
      await call('/setup', 'POST');
      toast.success('Default sections restored');
      await mutate();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setRestoring(false);
    }
  }

  const stats = useMemo(() => {
    const shown = sections.filter((s) => s.visible).length;
    const links = sections.reduce((n, s) => n + (s.acceptsLinks ? s.children.length : 0), 0);
    const styles = sections.find((s) => s.type === 'styles')?.feed;
    return { shown, hidden: sections.length - shown, links, styles };
  }, [sections]);

  const groupsFor = (section) => [...new Set((section?.children || []).map((c) => c.settings?.group).filter(Boolean))];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Menu"
        description="The sections across the top of your website. Reorder, rename or hide them, and add your own. Destinations, Travel Styles and Travel Info fill their dropdowns automatically."
        actions={
          <>
            <Link href="/admin/menu/styles" className="admin-btn admin-btn-secondary">
              <ListTree className="h-4 w-4" aria-hidden />
              Organize travel styles
            </Link>
            <Button disabled={!tree || sections.length >= limits.sections} onClick={() => setDialog({ mode: 'section' })}>
              <Plus className="h-4 w-4" aria-hidden />
              Add section
            </Button>
          </>
        }
      />

      {error && !tree ? (
        <ErrorState message={error.message || 'Could not load the menu.'} onRetry={refresh} />
      ) : isLoading || !tree ? (
        <div className="space-y-4" aria-busy="true">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-[72px]" />
            ))}
          </div>
          <Skeleton className="h-28" />
          <Skeleton className="h-80" />
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Sections on the site" value={stats.shown} icon={MenuIcon} />
            <StatCard label="Hidden sections" value={stats.hidden} icon={EyeOff} />
            <StatCard label="Custom dropdown links" value={stats.links} icon={Eye} />
            <StatCard label="Travel styles in menu" value={stats.styles ? `${stats.styles.inMenu}/${stats.styles.total}` : '0'} icon={Sparkles} />
          </div>

          {tree.missingDefaults?.length > 0 && (
            <div className="rounded-lg bg-[color:var(--admin-warning-subtle)] p-3 text-[color:var(--admin-warning)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p>
                  <span className="font-semibold">Some default items are missing:</span> {tree.missingDefaults.join(', ')}.
                </p>
                <Button size="sm" variant="secondary" loading={restoring} onClick={restore}>
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                  Restore defaults
                </Button>
              </div>
            </div>
          )}

          <Preview sections={sections} />

          <Surface className="!p-0 overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-[color:var(--admin-border)] px-4 py-3">
              <div>
                <h2 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
                  Sections, in the order they appear
                </h2>
                <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                  Changes appear on the website within about a minute.
                </p>
              </div>
              <span className="text-[color:var(--admin-fg-muted)] tabular-nums" style={{ fontSize: 'var(--admin-text-xs)' }}>
                {sections.length} of {limits.sections}
              </span>
            </div>
            <ul className="divide-y divide-[color:var(--admin-border)]">
              {sections.map((section, i) => (
                <MenuSectionRow
                  key={section.id}
                  section={section}
                  index={i}
                  count={sections.length}
                  busy={busy}
                  linkLimit={limits.links}
                  onMove={moveSection}
                  onToggle={toggleSection}
                  onEdit={(s) => setDialog({ mode: 'section', item: s })}
                  onDelete={(s) => setConfirm({ item: s })}
                  onAddLink={(s) => setDialog({ mode: 'link', parent: s })}
                  onMoveLink={moveLink}
                  onToggleLink={toggleLink}
                  onEditLink={(s, l) => setDialog({ mode: 'link', item: l, parent: s })}
                  onDeleteLink={(s, l) => setConfirm({ item: l, parent: s })}
                />
              ))}
            </ul>
          </Surface>
        </div>
      )}

      {dialog && (
        <MenuItemDialog
          mode={dialog.mode}
          item={dialog.item}
          parent={dialog.parent}
          icons={tree?.icons || []}
          groups={groupsFor(dialog.parent)}
          onClose={() => setDialog(null)}
          onSaved={async () => {
            setDialog(null);
            await mutate();
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(confirm)}
        destructive
        loading={deleting}
        title={confirm ? `Remove ${confirm.item.title}?` : ''}
        description={
          confirm?.item.type === 'dropdown'
            ? 'This removes the section and all of its links from the website. This cannot be undone.'
            : 'It will disappear from the website menu. This cannot be undone.'
        }
        confirmLabel="Remove"
        onConfirm={remove}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
