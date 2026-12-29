'use client';

import { useCallback, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, ArrowRight, CheckCircle2, Inbox, Loader2, Plus, RefreshCw } from 'lucide-react';
import useAdminData from '@/hooks/useAdminData';
import { PageHeader, Button, Callout, ConfirmDialog, SegmentedControl, Surface } from '@/components/admin/ui';
import { send } from './api';
import AnswerDialog from './AnswerDialog';
import AnswersPanel from './AnswersPanel';
import ContactPanel from './ContactPanel';
import KnowledgePanel from './KnowledgePanel';
import ReviewPanel from './ReviewPanel';
import TryPanel from './TryPanel';

const BASE = '/api/chatbot';

/** One calm place that says what, if anything, needs attention. */
function NextSteps({ ready, overview, reviewCount, syncing, onSync, onReview }) {
  if (!overview || reviewCount === undefined || ready === null) {
    return <div className="mb-5 h-14 animate-pulse rounded-xl bg-[color:var(--admin-bg-muted)]" aria-busy="true" />;
  }
  const learning = overview.learning?.pending?.length || overview.learning?.running;
  const stale = overview.sources.filter((s) => s.onSite && (s.changed > 0 || !s.lastSyncAt));
  const never = overview.totalChunks === 0;
  const items = [];
  if (never || stale.length) {
    items.push({
      key: 'sync',
      text: never
        ? 'The assistant has not read your website yet.'
        : `${stale.length} ${stale.length === 1 ? 'part of your website has' : 'parts of your website have'} changed since the assistant last read ${stale.length === 1 ? 'it' : 'them'}.`,
      action: (
        <Button size="sm" loading={syncing} onClick={onSync}>
          {!syncing && <RefreshCw className="h-3.5 w-3.5" aria-hidden />}
          Update now
        </Button>
      ),
    });
  }
  if (reviewCount > 0) {
    items.push({
      key: 'review',
      text: `${reviewCount} ${reviewCount === 1 ? 'question' : 'questions'} travellers asked that the assistant could not answer well.`,
      action: (
        <Button size="sm" variant={items.length ? 'secondary' : 'primary'} onClick={onReview}>
          Review
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Button>
      ),
    });
  }

  if (!items.length) {
    return (
      <div className="mb-5 flex items-center gap-3 rounded-xl bg-[color:var(--admin-success-subtle)] px-4 py-3 text-[color:var(--admin-success)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
        {learning ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden /> : <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />}
        <p>
          <span className="font-semibold">{learning ? 'Learning your latest changes…' : 'All good.'}</span>{' '}
          {learning
            ? 'It picks up website edits by itself within a minute.'
            : `The assistant is up to date and knows ${overview.totalChunks} things. Nothing needs your attention.`}
        </p>
      </div>
    );
  }

  return (
    <Surface className="mb-5">
      <p className="mb-2 font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
        Needs your attention
      </p>
      <ul className="divide-y divide-[color:var(--admin-border)]">
        {items.map((it) => (
          <li key={it.key} className="flex flex-col gap-2 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              {it.text}
            </p>
            {it.action}
          </li>
        ))}
      </ul>
    </Surface>
  );
}

export default function AdminChatbotPage() {
  const [tab, setTab] = useState('knowledge');
  const { data: status } = useAdminData(`${BASE}/status`, { revalidateOnFocus: true });
  const { data: overview, mutate: mutateOverview } = useAdminData(`${BASE}/admin/knowledge/overview`, { revalidateOnFocus: true });
  const { data: answersData, mutate: mutateAnswers } = useAdminData(`${BASE}/admin/knowledge/answers`);
  const { data: reviewData, error: reviewError, mutate: mutateReview, refresh: refreshReview } = useAdminData(`${BASE}/admin/review`, { revalidateOnFocus: true });

  const [dialog, setDialog] = useState(null); // { entry } | { prefill }
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [syncing, setSyncing] = useState(null); // source id | 'all'
  const [busyId, setBusyId] = useState(null);
  const [busyKey, setBusyKey] = useState(null);
  const [trySeed, setTrySeed] = useState(null);

  const answers = answersData?.answers;
  const review = reviewData?.items;
  const refreshAll = useCallback(() => Promise.all([mutateOverview(), mutateAnswers(), mutateReview()]), [mutateOverview, mutateAnswers, mutateReview]);

  async function sync(types) {
    const key = types?.length === 1 ? types[0] : 'all';
    setSyncing(key);
    try {
      const out = await send('POST', '/knowledge/sync', types ? { types } : {}, 'Could not update the assistant');
      const changed = (out.added || 0) + (out.updated || 0);
      toast.success(changed || out.deleted ? `Updated. ${changed} pieces learned or changed, ${out.deleted || 0} removed.` : 'Already up to date.');
      await mutateOverview();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSyncing(null);
    }
  }

  async function toggleAnswer(a, active) {
    setBusyId(a.id);
    try {
      await send('PATCH', `/knowledge/answers/${a.id}`, { active }, 'Could not change this answer');
      toast.success(active ? 'The assistant will use this answer.' : 'The assistant will no longer use this answer.');
      await Promise.all([mutateAnswers(), mutateOverview()]);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    setDeleting(true);
    try {
      await send('DELETE', `/knowledge/answers/${toDelete.id}`, undefined, 'Could not delete');
      toast.success('Answer deleted.');
      setToDelete(null);
      await Promise.all([mutateAnswers(), mutateOverview()]);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setDeleting(false);
    }
  }

  async function dismiss(item) {
    setBusyKey(item.key);
    try {
      await send('POST', '/review/resolve', { messageIds: item.messageIds, status: 'dismissed' }, 'Could not dismiss');
      await mutateReview();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusyKey(null);
    }
  }

  function afterSave(answer, { tryIt }) {
    setDialog(null);
    refreshAll();
    if (tryIt) {
      setTrySeed({ question: answer.question, nonce: Date.now() });
      setTab('try');
    } else if (tab !== 'answers' && tab !== 'review') {
      setTab('answers');
    }
  }

  const reviewCount = review?.length;
  const ready = status ? status.groqConfigured && (status.index?.total ?? 0) > 0 : null;
  const tabs = useMemo(
    () => [
      { value: 'knowledge', label: 'Knowledge' },
      { value: 'answers', label: 'Team answers', count: overview?.teamAnswers?.total },
      { value: 'contact', label: 'Contact & notes' },
      { value: 'review', label: 'To review', count: reviewCount },
      { value: 'try', label: 'Try it' },
    ],
    [overview, reviewCount],
  );

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Chatbot"
        description="The assistant travellers chat with on your website. See what it knows, teach it your own answers, and fix the questions it could not answer."
        actions={
          <Button onClick={() => setDialog({ prefill: {} })}>
            <Plus className="h-4 w-4" aria-hidden />
            Write an answer
          </Button>
        }
      />

      {status && !status.groqConfigured && (
        <Callout tone="warning" icon={AlertTriangle} title="The assistant cannot reply yet">
          The AI service key is missing on the server (GROQ_API_KEY), so travellers will see an error. Ask your developer to add it.
        </Callout>
      )}

      <NextSteps
        ready={ready}
        overview={overview}
        reviewCount={reviewError ? 0 : reviewCount}
        syncing={syncing === 'all'}
        onSync={() => sync(undefined)}
        onReview={() => setTab('review')}
      />

      <div className="mb-5 flex">
        <SegmentedControl options={tabs} value={tab} onChange={setTab} label="Chatbot sections" />
      </div>

      <div role="tabpanel">
        {tab === 'knowledge' && (
          <KnowledgePanel overview={overview} status={status} syncing={syncing} onSync={sync} onOpenAnswers={() => setTab('answers')} onOpenContact={() => setTab('contact')} />
        )}
        {tab === 'answers' && (
          <AnswersPanel
            answers={answers}
            busyId={busyId}
            onAdd={(prefill) => setDialog({ prefill: prefill || {} })}
            onEdit={(entry) => setDialog({ entry })}
            onDelete={setToDelete}
            onToggle={toggleAnswer}
            onTry={(a) => {
              setTrySeed({ question: a.question, nonce: Date.now() });
              setTab('try');
            }}
          />
        )}
        {tab === 'contact' && <ContactPanel />}
        {tab === 'review' && (
          <ReviewPanel
            items={review}
            error={reviewError}
            onRetry={refreshReview}
            busyKey={busyKey}
            onWrite={(it) => setDialog({ prefill: { question: it.question, resolves: it.messageIds } })}
            onDismiss={dismiss}
          />
        )}
        {tab === 'try' && <TryPanel seed={trySeed} onWriteAnswer={(question) => setDialog({ prefill: { question } })} />}
      </div>

      {dialog && (
        <AnswerDialog
          entry={dialog.entry}
          prefill={dialog.prefill}
          existing={answers}
          onClose={() => setDialog(null)}
          onSaved={afterSave}
          onEditExisting={(entry) => setDialog({ entry })}
        />
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this answer?"
        description={toDelete ? `The assistant will stop using “${toDelete.question}”. You can switch an answer off instead if you may need it again.` : ''}
        confirmLabel="Delete answer"
        destructive
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
