'use client';

import Link from 'next/link';
import { BookOpen, Building2, Globe, MapPin, MessageSquareText, Mountain, Newspaper, Package, RefreshCw, Shirt, Sparkles } from 'lucide-react';
import { Button, Callout, Skeleton, StatusPill, Surface } from '@/components/admin/ui';
import { timeAgo } from './api';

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
};

function SourceRow({ source, busy, onSync, onManage }) {
  const Icon = ICONS[source.id] || BookOpen;
  const empty = source.onSite === 0;
  const stale = source.changed > 0 && !empty;
  const neverRead = !source.lastSyncAt && !empty;
  return (
    <li className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[color:var(--admin-accent-subtle)] text-[color:var(--admin-accent)]">
          <Icon className="h-[18px] w-[18px]" aria-hidden />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              {source.label}
            </p>
            {empty ? (
              <StatusPill tone="neutral">Nothing published yet</StatusPill>
            ) : neverRead ? (
              <StatusPill tone="warning">Not read yet</StatusPill>
            ) : stale ? (
              <StatusPill tone="warning">{source.changed} changed</StatusPill>
            ) : (
              <StatusPill tone="success">Up to date</StatusPill>
            )}
          </div>
          <p className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
            {source.description}
          </p>
          <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
            {source.onSite} on the website · {source.chunks} pieces learned · updated {timeAgo(source.lastSyncAt)}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:ml-4">
        {source.admin && (
          <Link href={source.admin} className="admin-btn admin-btn-ghost admin-btn-sm">
            Manage
          </Link>
        )}
        {onManage && (
          <Button variant="ghost" size="sm" onClick={onManage}>
            Manage
          </Button>
        )}
        {(stale || neverRead || busy) && (
          <Button size="sm" loading={busy} onClick={() => onSync([source.id])} aria-label={`Update ${source.label}`}>
            {!busy && <RefreshCw className="h-3.5 w-3.5" aria-hidden />}
            Update
          </Button>
        )}
      </div>
    </li>
  );
}

export default function KnowledgePanel({ overview, status, syncing, onSync, onOpenAnswers, onOpenContact }) {
  const sources = overview?.sources;
  const changed = sources ? sources.filter((s) => s.onSite && (s.changed > 0 || !s.lastSyncAt)).length : 0;

  return (
    <div className="space-y-5">
      <Callout tone="info" icon={BookOpen} title="How the assistant learns">
        It answers only from what is below: your published website content, read automatically, and the answers your team writes. If a question is missing, write an answer for it.
      </Callout>

      <Surface>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
              From your website
            </h2>
            <p className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              {sources
                ? changed
                  ? `${changed} ${changed === 1 ? 'source has' : 'sources have'} changed since the assistant last read ${changed === 1 ? 'it' : 'them'}. It learns your edits automatically.`
                  : 'Everything is up to date. Website edits are learned automatically.'
                : 'Reading what the assistant knows…'}
            </p>
          </div>
          <Button variant="secondary" size="sm" loading={syncing === 'all'} onClick={() => onSync(undefined)}>
            {syncing !== 'all' && <RefreshCw className="h-3.5 w-3.5" aria-hidden />}
            Update everything
          </Button>
        </div>
        {sources ? (
          <ul className="divide-y divide-[color:var(--admin-border)]">
            {sources.map((s) => (
              <SourceRow key={s.id} source={s} busy={syncing === s.id || syncing === 'all'} onSync={onSync} onManage={s.id === 'company' ? onOpenContact : undefined} />
            ))}
          </ul>
        ) : (
          <div className="space-y-3" aria-busy="true">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        )}
      </Surface>

      <Surface>
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[color:var(--admin-accent-subtle)] text-[color:var(--admin-accent)]">
            <MessageSquareText className="h-[18px] w-[18px]" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              Your team&apos;s answers
            </p>
            <p className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              {overview
                ? overview.teamAnswers.total
                  ? `${overview.teamAnswers.active} in use${overview.teamAnswers.total > overview.teamAnswers.active ? `, ${overview.teamAnswers.total - overview.teamAnswers.active} switched off` : ''}. These take priority over website content.`
                  : 'None yet. Add policies, payment terms or anything not on the website.'
                : '…'}
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={onOpenAnswers}>
            Manage answers
          </Button>
        </div>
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
