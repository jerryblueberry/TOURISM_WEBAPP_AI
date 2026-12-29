'use client';

import { useEffect, useId, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Bot, ChevronDown, X } from 'lucide-react';
import { KNOWLEDGE_CATEGORIES, KNOWLEDGE_LIMITS } from '@tourism/shared';
import { Button, Field, Switch } from '@/components/admin/ui';
import { send } from './api';

/**
 * Write or edit a team answer.
 *   entry   the stored answer when editing
 *   prefill { question, category, resolves[] } when starting from a flagged question or an idea
 */
const STOP = new Set(['the', 'a', 'an', 'do', 'does', 'is', 'are', 'can', 'i', 'you', 'we', 'to', 'for', 'of', 'in', 'on', 'how', 'what', 'my', 'your', 'it', 'and', 'or', 'with']);
const words = (t) => new Set(String(t).toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w)));

/** An existing answer that asks (nearly) the same thing, so the team edits it instead of adding a second one. */
function findSimilar(question, answers, selfId) {
  const a = words(question);
  if (a.size < 2) return null;
  let best = null;
  for (const other of answers || []) {
    if (other.id === selfId) continue;
    const b = words(other.question);
    if (!b.size) continue;
    let shared = 0;
    a.forEach((w) => b.has(w) && (shared += 1));
    const score = shared / Math.min(a.size, b.size);
    if (score >= 0.75 && (!best || score > best.score)) best = { score, other };
  }
  return best?.other || null;
}

export default function AnswerDialog({ entry, prefill, existing, onClose, onSaved, onEditExisting }) {
  const editing = Boolean(entry);
  const titleId = useId();
  const first = useRef(null);
  const [form, setForm] = useState({
    question: entry?.question || prefill?.question || '',
    answer: entry?.answer || '',
    category: entry?.category || prefill?.category || 'General',
    href: entry?.href || '',
    active: entry ? entry.active : true,
  });
  const initial = useRef(form);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial.current);
  const hasExtras = form.category !== 'General' || Boolean(form.href);
  const similar = !editing || form.question !== entry.question ? findSimilar(form.question, existing, entry?.id) : null;

  function requestClose() {
    if (saving) return;
    if (dirty) setConfirmDiscard(true);
    else onClose();
  }
  const set = (patch) => {
    setForm((f) => ({ ...f, ...patch }));
    setErrors((e) => {
      const next = { ...e };
      Object.keys(patch).forEach((k) => delete next[k]);
      return next;
    });
  };

  const closeRef = useRef(requestClose);
  closeRef.current = requestClose;

  useEffect(() => {
    first.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, []);

  async function save(e, tryIt = false) {
    e?.preventDefault();
    setSaving(tryIt ? 'try' : 'save');
    try {
      const body = { ...form, ...(prefill?.resolves?.length && !editing ? { resolves: prefill.resolves } : {}) };
      const out = editing ? await send('PATCH', `/knowledge/answers/${entry.id}`, body, 'Could not save') : await send('POST', '/knowledge/answers', body, 'Could not save');
      toast.success('Saved. The assistant can use this answer now.');
      onSaved(out.answer, { tryIt });
    } catch (err) {
      if (err.fields) setErrors(err.fields);
      toast.error(err.message);
    } finally {
      setSaving(null);
    }
  }

  const L = KNOWLEDGE_LIMITS;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-[#2f1f14]/55" onClick={requestClose} />
      <form
        onSubmit={save}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) save(e);
        }}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="admin-surface relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden p-0"
        style={{ boxShadow: 'var(--admin-shadow-lg)' }}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[color:var(--admin-border)] px-5 py-4">
          <div>
            <h2 id={titleId} className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-lg)' }}>
              {editing ? 'Edit answer' : 'Write an answer'}
            </h2>
            <p className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              Tell the assistant what to say. It will use your words first.
            </p>
          </div>
          <button type="button" onClick={requestClose} aria-label="Close" className="admin-btn admin-btn-ghost admin-btn-icon -mr-2 -mt-1">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
          <Field label="Question" error={errors.question} hint="Write it the way a traveller would ask." htmlFor="kb-question">
            <input
              id="kb-question"
              ref={first}
              className="admin-input"
              value={form.question}
              maxLength={L.question.max}
              onChange={(e) => set({ question: e.target.value })}
              placeholder="e.g. Do you arrange airport pickup?"
              aria-invalid={Boolean(errors.question)}
            />
            {similar && (
              <p className="rounded-md bg-[color:var(--admin-warning-subtle)] px-2.5 py-1.5 text-[color:var(--admin-warning)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                You already have a similar answer: “{similar.question}”.{' '}
                {onEditExisting && (
                  <button type="button" className="font-semibold underline" onClick={() => onEditExisting(similar)}>
                    Edit that one instead
                  </button>
                )}
              </p>
            )}
          </Field>
          <Field label="Answer" error={errors.answer} htmlFor="kb-answer">
            <textarea
              id="kb-answer"
              className="admin-input min-h-[9rem] resize-y"
              value={form.answer}
              maxLength={L.answer.max}
              onChange={(e) => set({ answer: e.target.value })}
              placeholder={prefill?.starter ? `Example: ${prefill.starter}` : 'Two to four short sentences work best. Include what travellers need: prices, dates, how to book, who to contact.'}
              aria-invalid={Boolean(errors.answer)}
            />
            <div className="flex items-center justify-between gap-3 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
              <span>{form.answer.length < L.answer.min ? 'Write it in plain words, as you would tell a traveller.' : 'Looks good. Tip: put the most important fact first.'}</span>
              <span className="tabular-nums">
                {form.answer.length} / {L.answer.max}
              </span>
            </div>
          </Field>

          {form.answer.trim().length >= L.answer.min && (
            <div aria-label="Preview" className="rounded-lg bg-[color:var(--admin-bg-muted)] p-3">
              <p className="mb-2 font-medium uppercase tracking-wide text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                How a traveller will see it
              </p>
              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[color:var(--admin-accent)] text-white">
                  <Bot className="h-3.5 w-3.5" aria-hidden />
                </span>
                <div className="max-w-full rounded-2xl rounded-tl-sm border border-[color:var(--admin-border)] bg-[color:var(--admin-bg-elevated)] px-3 py-2 text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                  <p className="whitespace-pre-line break-words">{form.answer.trim()}</p>
                  {form.href && <p className="mt-1.5 font-medium text-[color:var(--admin-accent)]">Read more: {form.href}</p>}
                </div>
              </div>
            </div>
          )}
          <details className="group rounded-lg border border-[color:var(--admin-border)]" open={hasExtras || Object.keys(errors).some((k) => k === 'category' || k === 'href')}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              <span>
                Topic and link
                <span className="ml-2 font-normal text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                  Optional · {form.category}
                </span>
              </span>
              <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
          <div className="grid gap-4 px-3 pb-3 sm:grid-cols-2">
            <Field label="Topic" error={errors.category} htmlFor="kb-category">
              <select id="kb-category" className="admin-input" value={form.category} onChange={(e) => set({ category: e.target.value })}>
                {KNOWLEDGE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Link to a page" error={errors.href} hint="Optional. Shown as a button under the answer." htmlFor="kb-href">
              <input id="kb-href" className="admin-input" value={form.href} onChange={(e) => set({ href: e.target.value })} placeholder="/about/terms" aria-invalid={Boolean(errors.href)} />
            </Field>
          </div>
          </details>
          {editing && (
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                  Use this answer
                </p>
                <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                  Turn it off to stop the assistant using it without deleting it.
                </p>
              </div>
              <Switch checked={form.active} onChange={(v) => set({ active: v })} label="Use this answer" />
            </div>
          )}
        </div>

        {confirmDiscard ? (
          <div className="flex flex-col gap-2 border-t border-[color:var(--admin-border)] bg-[color:var(--admin-warning-subtle)] px-5 py-3 sm:flex-row sm:items-center sm:justify-between" role="alertdialog" aria-label="Discard changes">
            <p className="font-medium text-[color:var(--admin-warning)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              Discard what you wrote?
            </p>
            <div className="flex gap-2">
              <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setConfirmDiscard(false)}>
                Keep writing
              </button>
              <button type="button" className="admin-btn admin-btn-danger-solid" onClick={onClose}>
                Discard
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col-reverse gap-2 border-t border-[color:var(--admin-border)] px-5 py-3 sm:flex-row sm:items-center sm:justify-end">
            <span className="hidden text-[color:var(--admin-fg-muted)] sm:mr-auto sm:inline" style={{ fontSize: 'var(--admin-text-xs)' }}>
              Tip: press Ctrl or ⌘ + Enter to save
            </span>
            <button type="button" className="admin-btn admin-btn-secondary" onClick={requestClose} disabled={Boolean(saving)}>
              Cancel
            </button>
            <Button variant="secondary" loading={saving === 'try'} disabled={Boolean(saving)} onClick={(e) => save(e, true)}>
              Save and try it
            </Button>
            <Button type="submit" loading={saving === 'save'} disabled={Boolean(saving)}>
              {editing ? 'Save changes' : 'Save answer'}
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
