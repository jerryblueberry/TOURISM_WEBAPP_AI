'use client';

import { Suspense, useCallback, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSWRConfig } from 'swr';
import toast from 'react-hot-toast';
import { AlertTriangle, Plus } from 'lucide-react';
import useAdminData from '@/hooks/useAdminData';
import { PageHeader, Button, Callout, ConfirmDialog, SegmentedControl } from '@/components/admin/ui';
import { send } from './api';
import AnswerDialog from './AnswerDialog';
import AnswersPanel from './AnswersPanel';
import ContactPanel from './ContactPanel';
import ConversationsPanel from './ConversationsPanel';
import HomePanel from './HomePanel';
import ReviewPanel from './ReviewPanel';
import TryPanel from './TryPanel';
import WebsitePanel from './WebsitePanel';

const BASE = '/api/chatbot';
const WAITING_URL = `${BASE}/admin/conversations/waiting-count`;
const TABS = ['home', 'conversations', 'train', 'test'];
const SECTIONS = ['answers', 'teach', 'website', 'contact'];
const FILTERS = ['team', 'unhelpful', 'all'];
const oneOf = (value, list) => (list.includes(value) ? value : list[0]);
const LEARNED = { new: 'learned', edited: 'updated', removed: 'removed' };

/** "Everest Classic Trek updated." or "2 learned, 3 updated." */
function syncMessage(changes) {
  if (!changes.length) return 'Already up to date with your website.';
  if (changes.length === 1) return `${changes[0].title} ${LEARNED[changes[0].change]}.`;
  return `${Object.entries(LEARNED)
    .map(([change, word]) => [changes.filter((c) => c.change === change).length, word])
    .filter(([n]) => n)
    .map(([n, word]) => `${n} ${word}`)
    .join(', ')}.`;
}

function ChatbotAdmin() {
  const router = useRouter();
  const params = useSearchParams();
  const { mutate: mutateAny } = useSWRConfig();
  const tab = oneOf(params.get('tab'), TABS);
  const section = oneOf(params.get('section'), SECTIONS);
  const openId = params.get('open');
  // A link from an email opens one chat, which may not be waiting any more.
  const filter = oneOf(params.get('filter'), FILTERS);

  const go = useCallback(
    (nextTab, extra = {}) => {
      const query = new URLSearchParams();
      if (nextTab !== 'home') query.set('tab', nextTab);
      Object.entries(extra).forEach(([k, v]) => v && query.set(k, v));
      router.replace(`/admin/chatbot${query.size ? `?${query}` : ''}`, { scroll: false });
    },
    [router],
  );

  const { data: status } = useAdminData(`${BASE}/status`, { revalidateOnFocus: true });
  const { data: overview, mutate: mutateOverview } = useAdminData(`${BASE}/admin/knowledge/overview`, { revalidateOnFocus: true });
  const { data: answersData, mutate: mutateAnswers } = useAdminData(`${BASE}/admin/knowledge/answers`, { revalidateOnFocus: true });
  const { data: reviewData, error: reviewError, mutate: mutateReview, refresh: refreshReview } = useAdminData(`${BASE}/admin/review`, { revalidateOnFocus: true });
  const { data: changesData, error: changesError, mutate: mutateChanges } = useAdminData(`${BASE}/admin/knowledge/changes`, { revalidateOnFocus: true, revalidateOnMount: true });
  const { data: waitingData } = useAdminData(WAITING_URL, { refreshInterval: 15_000, revalidateOnFocus: true });
  const { data: gapsData } = useAdminData(tab === 'home' ? `${BASE}/admin/gaps` : null);

  const [dialog, setDialog] = useState(null); // { entry } | { prefill }
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [busyKey, setBusyKey] = useState(null);
  const [trySeed, setTrySeed] = useState(null);

  const answers = answersData?.answers;
  const review = reviewData?.items;
  const refreshAll = useCallback(() => Promise.all([mutateOverview(), mutateAnswers(), mutateReview(), mutateChanges()]), [mutateOverview, mutateAnswers, mutateReview, mutateChanges]);
  const refreshWaiting = useCallback(() => mutateAny(WAITING_URL), [mutateAny]);

  async function runSync(path, body) {
    try {
      const out = await send('POST', path, body, 'Could not sync');
      toast.success(syncMessage(out.changes || []));
      await refreshAll();
    } catch (e) {
      toast.error(e.message);
    }
  }

  async function sync() {
    setSyncing(true);
    await runSync('/knowledge/sync', {});
    setSyncing(false);
  }

  const syncPage = (page) => runSync('/knowledge/page/sync', { type: page.entityType, id: page.entityId });

  async function confirmAnswer(a) {
    setBusyId(a.id);
    try {
      await send('PATCH', `/knowledge/answers/${a.id}`, { checked: true }, 'Could not save');
      await mutateAnswers();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusyId(null);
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
      go('test');
    } else if (tab === 'home' || tab === 'test') {
      go('train');
    }
  }

  function tryAnswer(a) {
    setTrySeed({ question: a.question, nonce: Date.now() });
    go('test');
  }

  const reviewCount = review?.length;
  const toCheck = answers?.filter((a) => a.active && a.checkReason).length;
  const waiting = waitingData?.count;
  const changes = changesData?.changes;
  const tabs = useMemo(
    () => [
      { value: 'home', label: 'Home' },
      { value: 'conversations', label: 'Conversations', count: waiting || undefined },
      { value: 'train', label: 'Train', count: (reviewCount || 0) + (toCheck || 0) || undefined },
      { value: 'test', label: 'Test' },
    ],
    [waiting, reviewCount, toCheck],
  );
  const sections = [
    { value: 'answers', label: 'Questions & answers', count: answers?.length },
    { value: 'teach', label: 'To teach', count: reviewCount },
    { value: 'website', label: 'Website', count: changes?.length || undefined },
    { value: 'contact', label: 'Contact & notes' },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Chatbot"
        description="Reply to visitors, teach the assistant, and keep it in step with your website."
        actions={
          <Button onClick={() => setDialog({ prefill: {} })}>
            <Plus className="h-4 w-4" aria-hidden />
            Add a question
          </Button>
        }
      />

      {status && !status.groqConfigured && (
        <Callout tone="warning" icon={AlertTriangle} title="The assistant cannot reply yet">
          The AI service key is missing on the server (GROQ_API_KEY), so travellers will see an error. Ask your developer to add it.
        </Callout>
      )}

      <div className="mb-5 flex">
        <SegmentedControl options={tabs} value={tab} onChange={(v) => go(v)} label="Chatbot sections" />
      </div>

      <div role="tabpanel">
        {tab === 'home' && (
          <HomePanel
            waiting={waiting}
            review={reviewError ? 0 : reviewCount}
            toCheck={toCheck}
            changes={changes}
            changesError={changesError}
            overview={overview}
            gaps={gapsData?.itineraries}
            syncing={syncing}
            onSync={sync}
            onRetryChanges={() => mutateChanges()}
            onOpen={go}
          />
        )}
        {tab === 'conversations' && (
          <ConversationsPanel
            openId={openId}
            filter={filter}
            onSelect={(id) => go('conversations', { filter, open: id })}
            onFilter={(f) => go('conversations', { filter: f })}
            onChanged={refreshWaiting}
            onTeach={(question) => setDialog({ prefill: { question } })}
          />
        )}
        {tab === 'train' && (
          <>
            <div className="mb-4 flex">
              <SegmentedControl options={sections} value={section} onChange={(v) => go('train', { section: v })} label="Ways to train" />
            </div>
            {section === 'answers' && (
              <AnswersPanel
                answers={answers}
                busyId={busyId}
                onAdd={(prefill) => setDialog({ prefill: prefill || {} })}
                onEdit={(entry) => setDialog({ entry })}
                onDelete={setToDelete}
                onToggle={toggleAnswer}
                onConfirm={confirmAnswer}
                onTry={tryAnswer}
              />
            )}
            {section === 'teach' && (
              <ReviewPanel
                items={review}
                error={reviewError}
                onRetry={refreshReview}
                busyKey={busyKey}
                onWrite={(it) => setDialog({ prefill: { question: it.question, resolves: it.messageIds } })}
                onDismiss={dismiss}
              />
            )}
            {section === 'website' && (
              <WebsitePanel overview={overview} status={status} changes={changes} syncing={syncing} onSync={sync} onSyncPage={syncPage} onOpenContact={() => go('train', { section: 'contact' })} />
            )}
            {section === 'contact' && <ContactPanel />}
          </>
        )}
        {tab === 'test' && <TryPanel seed={trySeed} onWriteAnswer={(question) => setDialog({ prefill: { question } })} />}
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

// useSearchParams needs a Suspense boundary
export default function AdminChatbotPage() {
  return (
    <Suspense fallback={null}>
      <ChatbotAdmin />
    </Suspense>
  );
}
