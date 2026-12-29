'use client';

import Link from 'next/link';
import { ArrowRight, CheckCircle2, ClipboardCheck, GraduationCap, Loader2, Map, MessagesSquare, RefreshCw } from 'lucide-react';
import { sourceLabel } from '@tourism/shared';
import { Button, ErrorState, Skeleton, StatusPill, Surface } from '@/components/admin/ui';
import { timeAgo } from './api';

const CHANGE = { new: { label: 'New', tone: 'success' }, edited: { label: 'Edited', tone: 'info' }, removed: { label: 'Removed', tone: 'danger' } };
const SHOWN = 6;

const sm = { fontSize: 'var(--admin-text-sm)' };
const xs = { fontSize: 'var(--admin-text-xs)' };

export function ChangeList({ changes }) {
  const rest = changes.length - SHOWN;
  return (
    <ul className="space-y-1.5">
      {changes.slice(0, SHOWN).map((c) => (
        <li key={`${c.entityType}:${c.entityId}`} className="flex flex-wrap items-center gap-2" style={sm}>
          <StatusPill tone={CHANGE[c.change].tone}>{CHANGE[c.change].label}</StatusPill>
          <span className="min-w-0 break-words text-[color:var(--admin-fg)]">{c.title}</span>
          <span className="text-[color:var(--admin-fg-muted)]" style={xs}>
            {sourceLabel(c.entityType)}
          </span>
        </li>
      ))}
      {rest > 0 && (
        <li className="text-[color:var(--admin-fg-muted)]" style={xs}>
          and {rest} more
        </li>
      )}
    </ul>
  );
}

function Task({ icon: Icon, title, text, action, children }) {
  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[color:var(--admin-accent-subtle)] text-[color:var(--admin-accent)]">
          <Icon className="h-[18px] w-[18px]" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-[color:var(--admin-fg)]" style={sm}>
            {title}
          </h3>
          <p className="text-[color:var(--admin-fg-secondary)]" style={sm}>
            {text}
          </p>
          {children && <div className="mt-2.5">{children}</div>}
        </div>
      </div>
      {action && <div className="shrink-0 pl-12 sm:pl-0">{action}</div>}
    </li>
  );
}

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** What needs a person today, most urgent first. */
export default function HomePanel({ waiting, review, toCheck, changes, changesError, overview, gaps, syncing, onSync, onRetryChanges, onOpen }) {
  const loading = waiting === undefined || review === undefined || toCheck === undefined || (changes === undefined && !changesError);
  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-40" />
        <Skeleton className="h-24" />
      </div>
    );
  }

  const tasks = [];
  if (waiting > 0) {
    tasks.push(
      <Task
        key="chats"
        icon={MessagesSquare}
        title={count(waiting, 'visitor is waiting for you', 'visitors are waiting for you')}
        text="They asked to talk to your team. Your reply appears in their chat."
        action={
          <Button size="sm" onClick={() => onOpen('conversations', { filter: 'team' })}>
            Open chats
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Button>
        }
      />
    );
  }
  if (changes?.length) {
    tasks.push(
      <Task
        key="sync"
        icon={RefreshCw}
        title={count(changes.length, 'website change to learn', 'website changes to learn')}
        text="The assistant learns edits by itself within a minute. Sync now if you do not want to wait."
        action={
          <Button size="sm" loading={syncing} onClick={onSync}>
            {!syncing && <RefreshCw className="h-3.5 w-3.5" aria-hidden />}
            Sync now
          </Button>
        }
      >
        <ChangeList changes={changes} />
      </Task>
    );
  }
  if (toCheck > 0) {
    tasks.push(
      <Task
        key="check"
        icon={ClipboardCheck}
        title={count(toCheck, 'answer to check', 'answers to check')}
        text="The page these answers are about has changed. Make sure they still say the same thing."
        action={
          <Button size="sm" variant="secondary" onClick={() => onOpen('train', { section: 'answers' })}>
            Check
          </Button>
        }
      />
    );
  }
  if (review > 0) {
    tasks.push(
      <Task
        key="teach"
        icon={GraduationCap}
        title={count(review, 'question to teach', 'questions to teach')}
        text="Travellers asked these and the assistant could not answer well."
        action={
          <Button size="sm" variant="secondary" onClick={() => onOpen('train', { section: 'teach' })}>
            Teach
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      {changesError && <ErrorState message="Could not compare the assistant with your website." onRetry={onRetryChanges} />}
      {tasks.length ? (
        <Surface>
          <h2 className="mb-4 font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
            Needs your attention
          </h2>
          <ul className="divide-y divide-[color:var(--admin-border)]">{tasks}</ul>
        </Surface>
      ) : (
        !changesError && (
          <div className="flex items-center gap-3 rounded-xl bg-[color:var(--admin-success-subtle)] px-4 py-4 text-[color:var(--admin-success)]" style={sm}>
            {syncing ? <Loader2 className="h-5 w-5 shrink-0 animate-spin" aria-hidden /> : <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden />}
            <p>
              <span className="font-semibold">All good.</span> Nobody is waiting, and the assistant matches your website.
            </p>
          </div>
        )
      )}

      <Surface>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
              What it knows
            </h2>
            <p className="text-[color:var(--admin-fg-secondary)]" style={sm}>
              {overview
                ? `${overview.sources.reduce((n, s) => n + s.onSite, 0)} pages of your website and ${count(overview.teamAnswers.active, 'answer', 'answers')} from your team. Last synced ${timeAgo(overview.lastSyncAt)}.`
                : '…'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="ghost" onClick={() => onOpen('train', { section: 'website' })}>
              See what it learned
            </Button>
            <Button size="sm" variant="secondary" loading={syncing} onClick={onSync}>
              {!syncing && <RefreshCw className="h-3.5 w-3.5" aria-hidden />}
              Sync website
            </Button>
          </div>
        </div>
      </Surface>

      {gaps?.length > 0 && (
        <details className="admin-surface p-4 sm:p-5">
          <summary className="flex cursor-pointer list-none items-start gap-3">
            <Map className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[color:var(--admin-accent)]" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-[color:var(--admin-fg)]" style={sm}>
                {count(gaps.length, 'trek has', 'treks have')} missing itinerary days
              </span>
              <span className="block text-[color:var(--admin-fg-secondary)]" style={sm}>
                The assistant tells travellers which days are not published yet. Add them to give a full answer.
              </span>
            </span>
            <span className="shrink-0 text-[color:var(--admin-accent)]" style={sm}>
              Show
            </span>
          </summary>
          <ul className="mt-3 divide-y divide-[color:var(--admin-border)]">
            {gaps.map((g) => (
              <li key={g.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5" style={sm}>
                <span className="min-w-0 text-[color:var(--admin-fg)]">
                  {g.title}{' '}
                  <span className="text-[color:var(--admin-fg-muted)]">
                    · {g.missing === 1 ? 'day' : 'days'} {g.days} of {g.total}
                  </span>
                </span>
                <Link href={`/admin/treks/${g.id}/itinerary`} className="font-medium text-[color:var(--admin-accent)] hover:underline">
                  Add days
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
