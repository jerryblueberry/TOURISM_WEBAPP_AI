'use client';

import { CheckCircle2 } from 'lucide-react';
import { Button, EmptyState, ErrorState, Skeleton, StatusPill, Surface } from '@/components/admin/ui';
import { timeAgo } from './api';

const REASONS = {
  not_helpful: { label: 'Marked not helpful', tone: 'danger' },
  unanswered: { label: 'No answer found', tone: 'warning' },
  low_confidence: { label: 'Not confident', tone: 'info' },
};

export default function ReviewPanel({ items, error, onRetry, busyKey, onWrite, onDismiss }) {
  if (error && !items) return <ErrorState message={error.message || 'Could not load the questions.'} onRetry={onRetry} />;
  if (!items) {
    return (
      <div className="space-y-3" aria-busy="true">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <EmptyState
        icon={CheckCircle2}
        title="Nothing to review"
        description="When the assistant cannot answer a traveller, or they mark a reply not helpful, the question appears here so you can teach it the right answer."
      />
    );
  }
  return (
    <div className="space-y-3">
      <p className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
        Questions travellers asked that the assistant could not answer well, from the last 60 days. Write an answer and it is used straight away.
      </p>
      <ul className="space-y-3">
        {items.map((it) => {
          const reason = REASONS[it.reason] || REASONS.low_confidence;
          return (
            <li key={it.key}>
              <Surface>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                        “{it.question}”
                      </h3>
                      <StatusPill tone={reason.tone}>{reason.label}</StatusPill>
                      {it.count > 1 && <StatusPill tone="neutral">Asked {it.count} times</StatusPill>}
                    </div>
                    <p className="line-clamp-3 rounded-lg bg-[color:var(--admin-bg-muted)] px-3 py-2 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                      <span className="font-medium text-[color:var(--admin-fg)]">Assistant said: </span>
                      {it.answer}
                    </p>
                    <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                      Last asked {timeAgo(it.lastAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button size="sm" onClick={() => onWrite(it)}>
                      Write answer
                    </Button>
                    <Button variant="ghost" size="sm" loading={busyKey === it.key} onClick={() => onDismiss(it)}>
                      Dismiss
                    </Button>
                  </div>
                </div>
              </Surface>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
