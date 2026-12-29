'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, ExternalLink, Pencil, Play, Plus, Trash2, MessageSquareText } from 'lucide-react';
import { ANSWER_IDEAS, KNOWLEDGE_CATEGORIES } from '@tourism/shared';
import { Button, EmptyState, FilterSelect, IconButton, SearchInput, Skeleton, StatusPill, Surface, Switch } from '@/components/admin/ui';

export default function AnswersPanel({ answers, busyId, onAdd, onEdit, onDelete, onToggle, onTry, onConfirm }) {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (answers || []).filter(
      (a) => (!category || a.category === category) && (!needle || `${a.question} ${a.answer}`.toLowerCase().includes(needle)),
    ).sort((a, b) => Boolean(b.checkReason) - Boolean(a.checkReason));
  }, [answers, q, category]);

  if (!answers) {
    return (
      <div className="space-y-3" aria-busy="true">
        <Skeleton className="h-12" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
    );
  }

  if (answers.length === 0) {
    return (
      <div className="space-y-4">
        <EmptyState
          icon={MessageSquareText}
          title="Teach the assistant your own answers"
          description="Add what is not on the website: payment terms, cancellation rules, airport pickup, anything travellers keep asking. The assistant uses your words first."
          action={
            <button type="button" className="admin-btn admin-btn-primary" onClick={() => onAdd()}>
              <Plus className="h-4 w-4" aria-hidden />
              Write the first answer
            </button>
          }
        />
        <Surface>
          <p className="mb-3 font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
            Good ones to start with
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {ANSWER_IDEAS.map((idea) => (
              <li key={idea.question}>
                <button
                  type="button"
                  onClick={() => onAdd({ question: idea.question, category: idea.category, starter: idea.starter })}
                  className="w-full rounded-lg border border-[color:var(--admin-border)] bg-[color:var(--admin-bg-elevated)] p-3 text-left transition-colors hover:border-[color:var(--admin-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--admin-accent)]"
                >
                  <span className="block font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                    {idea.question}
                  </span>
                  <span className="block text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                    {idea.hint}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Surface>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <SearchInput value={q} onChange={setQ} placeholder="Search answers" className="flex-1" />
        <FilterSelect value={category} onChange={setCategory} label="Topic">
          <option value="">All topics</option>
          {KNOWLEDGE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </FilterSelect>
      </div>

      {shown.length === 0 ? (
        <EmptyState title="No answers match" description="Try a different search or topic." />
      ) : (
        <ul className="space-y-3">
          {shown.map((a) => (
            <li key={a.id}>
              <Surface className={a.active ? '' : 'opacity-70'}>
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                        {a.question}
                      </h3>
                      <StatusPill tone="accent">{a.category}</StatusPill>
                      {!a.active && <StatusPill tone="neutral">Switched off</StatusPill>}
                    </div>
                    <p className="line-clamp-3 whitespace-pre-line text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                      {a.answer}
                    </p>
                    {a.checkReason && (
                      <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[color:var(--admin-warning-subtle)] px-3 py-2 text-[color:var(--admin-warning)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
                        <span className="min-w-0 flex-1 basis-44">{a.checkReason} Is this answer still right?</span>
                        <Button size="sm" variant="secondary" loading={busyId === a.id} onClick={() => onConfirm(a)}>
                          Still right
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => onEdit(a)}>
                          Edit
                        </Button>
                      </div>
                    )}
                    {a.href && (
                      <a href={a.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[color:var(--admin-accent)] hover:underline" style={{ fontSize: 'var(--admin-text-xs)' }}>
                        {a.href} <ExternalLink className="h-3 w-3" aria-hidden />
                      </a>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Switch checked={a.active} disabled={busyId === a.id} onChange={(v) => onToggle(a, v)} label={a.active ? 'Switch off' : 'Switch on'} />
                    <IconButton label={`Try "${a.question}" in the assistant`} onClick={() => onTry(a)}>
                      <Play className="h-4 w-4" aria-hidden />
                    </IconButton>
                    <IconButton label={`Edit "${a.question}"`} onClick={() => onEdit(a)}>
                      <Pencil className="h-4 w-4" aria-hidden />
                    </IconButton>
                    <IconButton label={`Delete "${a.question}"`} onClick={() => onDelete(a)}>
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </IconButton>
                  </div>
                </div>
              </Surface>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
