'use client';

import Link from 'next/link';
import { useState } from 'react';
import { BookOpen, Building2, ChevronDown, ExternalLink, FileText, Globe, MapPin, Mountain, Newspaper, Package, Pencil, RefreshCw, Shirt, Sparkles } from 'lucide-react';
import useAdminData from '@/hooks/useAdminData';
import { Button, ErrorState, SearchInput, Skeleton, StatusPill, Surface } from '@/components/admin/ui';
import { BASE, timeAgo } from './api';

const ICONS = {
  trek: Mountain,
  region: MapPin,
  country: Globe,
  tour: Package,
  blog: Newspaper,
  travelInfo: BookOpen,
  style: Sparkles,
  gear: Shirt,
  company: Building2,
  page: FileText,
};
const sm = { fontSize: 'var(--admin-text-sm)' };
const xs = { fontSize: 'var(--admin-text-xs)' };

/** Exactly what the assistant learned from one page. */
function Learned({ page }) {
  // The time is part of the address so the text is fetched again after a sync.
  const { data, error, refresh } = useAdminData(`${BASE}/knowledge/page?${new URLSearchParams({ type: page.entityType, id: page.entityId, learned: page.updatedAt || '' })}`);
  if (error) return <ErrorState message="Could not load this page." onRetry={refresh} />;
  if (!data) return <Skeleton className="h-20" />;
  return (
    <div className="max-h-80 space-y-3 overflow-y-auto rounded-lg bg-[color:var(--admin-bg-muted)] p-3" tabIndex={0} role="region" aria-label={`What it learned from ${page.title}`}>
      {data.pieces.map((p) => (
        <div key={p.id}>
          {p.section && (
            <p className="font-semibold text-[color:var(--admin-fg)]" style={xs}>
              {p.section}
            </p>
          )}
          <p className="whitespace-pre-line break-words text-[color:var(--admin-fg-secondary)]" style={sm}>
            {p.text}
          </p>
        </div>
      ))}
    </div>
  );
}

function PageRow({ page, source, change, busy, onSync, onManage }) {
  const [open, setOpen] = useState(false);
  const edit = source.admin ? `${source.admin}/${page.entityId}/edit` : null;
  return (
    <li className="py-2.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex min-h-9 min-w-0 flex-1 basis-52 items-center gap-2 text-left font-medium text-[color:var(--admin-fg)] hover:text-[color:var(--admin-accent)]" style={sm}>
          <ChevronDown className={`h-4 w-4 shrink-0 text-[color:var(--admin-fg-muted)] transition-transform ${open ? '' : '-rotate-90'}`} aria-hidden />
          <span className="min-w-0 break-words">{page.title}</span>
          {change && <StatusPill tone="warning">{change.change === 'removed' ? 'No longer on the website' : 'Changed'}</StatusPill>}
        </button>
        <div className="flex shrink-0 items-center gap-1 pl-6 sm:pl-0">
          {page.href && (
            <a href={page.href} target="_blank" rel="noopener noreferrer" className="admin-btn admin-btn-ghost admin-btn-sm" aria-label={`View ${page.title} on the website`}>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              View
            </a>
          )}
          {edit && change?.change !== 'removed' && (
            <Link href={edit} className="admin-btn admin-btn-ghost admin-btn-sm" aria-label={`Edit ${page.title}`}>
              <Pencil className="h-3.5 w-3.5" aria-hidden />
              Edit
            </Link>
          )}
          {onManage && (
            <Button size="sm" variant="ghost" onClick={onManage}>
              <Pencil className="h-3.5 w-3.5" aria-hidden />
              Edit
            </Button>
          )}
          <Button size="sm" variant={change ? 'primary' : 'ghost'} loading={busy} onClick={() => onSync(page)} aria-label={`Sync ${page.title}`}>
            {!busy && <RefreshCw className="h-3.5 w-3.5" aria-hidden />}
            Sync
          </Button>
        </div>
      </div>
      {open && (
        <div className="mt-2 sm:pl-6">
          <p className="mb-1.5 text-[color:var(--admin-fg-muted)]" style={xs}>
            Learned {timeAgo(page.updatedAt)}
          </p>
          <Learned page={page} />
        </div>
      )}
    </li>
  );
}

function SourceGroup({ source, pages, changes, search, busyPage, onSyncPage, onManage }) {
  const Icon = ICONS[source.id] || BookOpen;
  const pending = changes.filter((c) => c.entityType === source.id);
  const fresh = pending.filter((c) => c.change === 'new');
  const list = search ? pages.filter((p) => p.title.toLowerCase().includes(search)) : pages;
  const [wanted, setWanted] = useState(false);
  const open = wanted || Boolean(search);
  if (search && !list.length) return null;
  return (
    <li className="py-3.5 first:pt-0 last:pb-0">
      <button type="button" aria-expanded={open} onClick={() => setWanted((v) => !v)} className="flex w-full items-center gap-3 text-left">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[color:var(--admin-accent-subtle)] text-[color:var(--admin-accent)]">
          <Icon className="h-[18px] w-[18px]" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-[color:var(--admin-fg)]" style={sm}>
              {source.label}
            </span>
            {pending.length ? <StatusPill tone="warning">{pending.length} to sync</StatusPill> : pages.length ? <StatusPill tone="success">Up to date</StatusPill> : <StatusPill tone="neutral">Nothing published yet</StatusPill>}
          </span>
          <span className="block text-[color:var(--admin-fg-secondary)]" style={sm}>
            {source.description}
          </span>
        </span>
        <span className="shrink-0 tabular-nums text-[color:var(--admin-fg-muted)]" style={sm}>
          {pages.length}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-[color:var(--admin-fg-muted)] transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open && (
        <ul className="mt-2 divide-y divide-[color:var(--admin-border)] sm:pl-12">
          {list.map((p) => (
            <PageRow
              key={p.entityId}
              page={p}
              source={source}
              change={pending.find((c) => c.entityId === p.entityId)}
              busy={busyPage === `${p.entityType}:${p.entityId}`}
              onSync={onSyncPage}
              onManage={source.id === 'company' ? onManage : undefined}
            />
          ))}
          {!search &&
            fresh.map((p) => (
              <li key={p.entityId} className="flex flex-wrap items-center gap-2 py-2.5" style={sm}>
                <span className="min-w-0 flex-1 text-[color:var(--admin-fg)]">{p.title}</span>
                <StatusPill tone="success">New</StatusPill>
                <Button size="sm" loading={busyPage === `${p.entityType}:${p.entityId}`} onClick={() => onSyncPage(p)} aria-label={`Sync ${p.title}`}>
                  Sync
                </Button>
              </li>
            ))}
        </ul>
      )}
    </li>
  );
}

export default function WebsitePanel({ overview, status, changes = [], syncing, onSync, onSyncPage, onOpenContact }) {
  const { data, error, refresh } = useAdminData(`${BASE}/knowledge/pages`, { revalidateOnMount: true });
  const [q, setQ] = useState('');
  const [busyPage, setBusyPage] = useState(null);
  const sources = overview?.sources;
  const search = q.trim().toLowerCase();
  const matches = !search || data?.pages.some((p) => p.title.toLowerCase().includes(search));

  async function syncPage(page) {
    setBusyPage(`${page.entityType}:${page.entityId}`);
    await onSyncPage(page);
    await refresh();
    setBusyPage(null);
  }

  return (
    <div className="space-y-5">
      <Surface>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 basis-60">
            <h2 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
              Learned from your website
            </h2>
            <p className="text-[color:var(--admin-fg-secondary)]" style={sm}>
              Edits are learned by themselves within a minute. Open a page to read exactly what the assistant knows about it.
            </p>
          </div>
          <Button size="sm" loading={syncing} onClick={() => onSync().then(refresh)}>
            {!syncing && <RefreshCw className="h-3.5 w-3.5" aria-hidden />}
            Sync website
          </Button>
        </div>
        <SearchInput value={q} onChange={setQ} placeholder="Find a page" className="mb-4 w-full" aria-label="Find a page" />
        {error && !data ? (
          <ErrorState message="Could not load what the assistant learned." onRetry={refresh} />
        ) : sources && data ? (
          <ul className="divide-y divide-[color:var(--admin-border)]">
            {sources.map((s) => (
              <SourceGroup key={s.id} source={s} pages={data.pages.filter((p) => p.entityType === s.id)} changes={changes} search={search} busyPage={busyPage} onSyncPage={syncPage} onManage={onOpenContact} />
            ))}
            {!matches && (
              <li className="py-4 text-center text-[color:var(--admin-fg-muted)]" style={sm}>
                No page matches “{q.trim()}”.
              </li>
            )}
          </ul>
        ) : (
          <div className="space-y-3" aria-busy="true">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        )}
      </Surface>

      <details className="admin-surface group p-4 sm:p-5">
        <summary className="cursor-pointer list-none font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
          Technical details
          <span className="ml-2 font-normal text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
            for your developer
          </span>
        </summary>
        {status ? (
          <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2" style={{ fontSize: 'var(--admin-text-sm)' }}>
            {[
              ['AI service (Groq)', status.groqConfigured ? 'Connected' : 'Missing API key'],
              ['Model', status.model],
              ['Backup model', status.fallbackModel],
              ['Answer style', status.mode === 'agent' ? 'Agent (uses tools)' : 'Search then answer'],
              ['Search method', `${status.vectorBackend}, ${status.embeddingModel}`],
              ['Limit per visitor', `${status.rateLimitPerMin} questions a minute`],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-[color:var(--admin-fg-muted)]">{k}</dt>
                <dd className="break-all font-medium text-[color:var(--admin-fg)]">{v}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <Skeleton className="mt-4 h-20" />
        )}
      </details>
    </div>
  );
}
