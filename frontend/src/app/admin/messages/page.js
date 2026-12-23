'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  Archive,
  ArrowLeft,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Copy,
  Inbox,
  Mail,
  MailOpen,
  Reply,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useSWRConfig } from 'swr';
import useAdminData from '@/hooks/useAdminData';
import { Avatar, ago, createApi, listTime } from '@/components/admin/inboxParts';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  IconButton,
  PageHeader,
  SearchInput,
  SegmentedControl,
  Skeleton,
  StatusPill,
  Surface,
} from '@/components/admin/ui';

const API = '/api/contact/admin';

const STATUS_LABEL = { NEW: 'New', READ: 'Read', REPLIED: 'Replied', ARCHIVED: 'Archived', SPAM: 'Spam' };
const STATUS_TONE = { NEW: 'accent', READ: 'neutral', REPLIED: 'success', ARCHIVED: 'neutral', SPAM: 'danger' };

const EMPTY = {
  '': { title: 'Your inbox is empty', description: 'Messages from your website contact form will show up here.' },
  NEW: { title: 'Nothing unread', description: 'You are all caught up.' },
  REPLIED: { title: 'No replies yet', description: 'Messages you have answered will be listed here.' },
  ARCHIVED: { title: 'Nothing archived', description: 'Archive messages you are done with to keep the inbox tidy.' },
  SPAM: { title: 'No spam', description: 'Messages that look like spam are held here, away from your inbox.' },
};

const call = createApi(API);

function replyLink(msg) {
  const quoted = String(msg.message || '')
    .slice(0, 800)
    .split('\n')
    .map((l) => `> ${l}`)
    .join('\n');
  const body = `Hi ${String(msg.name || '').split(' ')[0] || 'there'},\n\n\n\nBest regards\n\nOn ${new Date(msg.createdAt).toLocaleDateString()} you wrote:\n${quoted}`;
  const subject = /^re:/i.test(msg.subject) ? msg.subject : `Re: ${msg.subject}`;
  return `mailto:${msg.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function MessagesInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { mutate: globalMutate } = useSWRConfig();

  const [tab, setTab] = useState('');
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(params.get('open') || null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState(() => new Set());
  const [confirm, setConfirm] = useState(null); // { ids, label }
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(q.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const listUrl = useMemo(() => {
    const sp = new URLSearchParams({ page: String(page), pageSize: '20' });
    if (tab) sp.set('status', tab);
    if (debouncedQ) sp.set('q', debouncedQ);
    return `${API}?${sp}`;
  }, [tab, debouncedQ, page]);

  const { data, error, isLoading, refresh } = useAdminData(listUrl, { refreshInterval: 30_000 });
  const items = useMemo(() => data?.items || [], [data]);
  const counts = data?.counts || {};
  const totalPages = Math.max(1, Math.ceil((data?.total || 0) / (data?.pageSize || 20)));
  const unread = counts.NEW || 0;

  // Opening a message marks it read on the server, so it is fetched on its own and never refetched on focus
  const { data: detail, isLoading: detailLoading, mutate: mutateDetail } = useAdminData(openId ? `${API}/${openId}` : null, {
    revalidateOnMount: true,
    revalidateOnFocus: false,
    keepPreviousData: false,
  });
  const msg = detail?.item;

  const index = items.findIndex((m) => m.id === openId);

  const refreshAll = useCallback(() => {
    refresh();
    globalMutate(`${API}/unread-count`);
  }, [refresh, globalMutate]);

  const select = useCallback(
    (id) => {
      setOpenId(id);
      setNote('');
      setShowDetails(false);
      router.replace(id ? `/admin/messages?open=${id}` : '/admin/messages', { scroll: false });
      if (id) setTimeout(refreshAll, 500); // opening flips New to Read
    },
    [router, refreshAll],
  );

  /** After removing the open message from view, move on to the next one so triage flows. */
  const advance = useCallback(
    (fromId) => {
      const i = items.findIndex((m) => m.id === fromId);
      const next = items[i + 1] || items[i - 1];
      select(next && next.id !== fromId ? next.id : null);
    },
    [items, select],
  );

  // Keyboard triage: j / k to move, e to archive (ignored while typing)
  const stateRef = useRef({});
  stateRef.current = { items, index, openId, msg };
  useEffect(() => {
    function onKey(e) {
      const t = e.target;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return;
      const { items: list, index: i, openId: id } = stateRef.current;
      if (e.key === 'j' || e.key === 'ArrowDown') {
        const n = list[i + 1] || (i < 0 ? list[0] : null);
        if (n) {
          e.preventDefault();
          select(n.id);
        }
      } else if (e.key === 'k' || e.key === 'ArrowUp') {
        const p = list[i - 1];
        if (p) {
          e.preventDefault();
          select(p.id);
        }
      } else if (e.key === 'e' && id && stateRef.current.msg && stateRef.current.msg.status !== 'ARCHIVED') {
        e.preventDefault();
        document.getElementById('msg-archive')?.click();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [select]);

  async function setStatus(m, status, { undo = true, message, leave = false } = {}) {
    const previous = m.status;
    setBusy(true);
    try {
      const out = await call('PATCH', `/${m.id}`, { status });
      mutateDetail({ success: true, item: out.item }, { revalidate: false });
      refreshAll();
      if (undo && previous !== status) {
        toast(
          (t) => (
            <span className="flex items-center gap-3">
              {message}
              <button
                type="button"
                className="font-semibold text-[color:var(--admin-accent)] underline"
                onClick={async () => {
                  toast.dismiss(t.id);
                  try {
                    const back = await call('PATCH', `/${m.id}`, { status: previous });
                    mutateDetail({ success: true, item: back.item }, { revalidate: false });
                    refreshAll();
                  } catch (e) {
                    toast.error(e.message);
                  }
                }}
              >
                Undo
              </button>
            </span>
          ),
          { duration: 6000 },
        );
      } else if (message) {
        toast.success(message);
      }
      if (leave) advance(m.id);
      return true;
    } catch (e) {
      toast.error(e.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function bulk(action, ids, doneText) {
    setBusy(true);
    try {
      const out = await call('POST', '/bulk', { action, ids });
      toast.success(doneText ? doneText(out.count) : 'Done.');
      setSelected(new Set());
      if (ids?.includes(openId) && action !== 'read' && action !== 'unread') select(null);
      refreshAll();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    const ids = confirm.ids;
    setConfirm(null);
    await bulk('delete', ids, (n) => (n === 1 ? 'Message deleted.' : `${n} messages deleted.`));
  }

  async function addNote() {
    const text = note.trim();
    if (!text || !msg) return;
    setBusy(true);
    try {
      const out = await call('PATCH', `/${msg.id}`, { note: text });
      mutateDetail({ success: true, item: out.item }, { revalidate: false });
      setNote('');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(msg.email);
      toast.success('Email address copied.');
    } catch {
      toast.error('Could not copy. Select the address instead.');
    }
  }

  const toggle = (id) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const allSelected = items.length > 0 && items.every((m) => selected.has(m.id));
  const selectedIds = [...selected].filter((id) => items.some((m) => m.id === id));

  const tabs = [
    { value: '', label: 'Inbox', count: (counts.NEW || 0) + (counts.READ || 0) + (counts.REPLIED || 0) },
    { value: 'NEW', label: 'Unread', count: counts.NEW || 0 },
    { value: 'REPLIED', label: 'Replied', count: counts.REPLIED || 0 },
    { value: 'ARCHIVED', label: 'Archived', count: counts.ARCHIVED || 0 },
    { value: 'SPAM', label: 'Spam', count: counts.SPAM || 0 },
  ];

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Messages"
        description="Messages from your website contact form. Reply by email and keep track of who has been answered."
        actions={
          unread > 0 && (
            <Button variant="secondary" disabled={busy} onClick={() => bulk('readAll', undefined, () => 'All messages marked as read.')}>
              <CheckCheck className="h-4 w-4" aria-hidden />
              Mark all as read
            </Button>
          )
        }
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <SegmentedControl
          label="Message folders"
          options={tabs}
          value={tab}
          onChange={(v) => {
            setTab(v);
            setPage(1);
            setSelected(new Set());
          }}
        />
        <SearchInput value={q} onChange={setQ} placeholder="Search name, email or text" className="w-full sm:ml-auto sm:w-72" aria-label="Search messages" />
      </div>

      {error && <ErrorState message="Could not load messages." onRetry={refresh} />}

      <div className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr]">
        {/* List */}
        <Surface className={`self-start p-0 ${openId ? 'hidden lg:block' : ''} ${!isLoading && items.length === 0 ? 'border-0 bg-transparent shadow-none' : ''}`}>
          {items.length > 0 && (
            <div className="flex min-h-[3rem] items-center gap-3 border-b border-[color:var(--admin-border)] px-4 py-2">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[color:var(--admin-accent)]"
                checked={allSelected}
                onChange={() => setSelected(allSelected ? new Set() : new Set(items.map((m) => m.id)))}
                aria-label="Select all messages on this page"
              />
              {selectedIds.length ? (
                <div className="flex flex-1 flex-wrap items-center gap-1.5">
                  <span className="mr-1 font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                    {selectedIds.length} selected
                  </span>
                  <IconButton label="Mark as read" disabled={busy} onClick={() => bulk('read', selectedIds, (n) => `${n} marked as read.`)}>
                    <MailOpen className="h-4 w-4" aria-hidden />
                  </IconButton>
                  {tab !== 'ARCHIVED' && (
                    <IconButton label="Archive" disabled={busy} onClick={() => bulk('archive', selectedIds, (n) => `${n} archived.`)}>
                      <Archive className="h-4 w-4" aria-hidden />
                    </IconButton>
                  )}
                  {tab === 'SPAM' ? (
                    <IconButton label="Not spam" disabled={busy} onClick={() => bulk('notSpam', selectedIds, (n) => `${n} moved back to the inbox.`)}>
                      <ShieldCheck className="h-4 w-4" aria-hidden />
                    </IconButton>
                  ) : (
                    <IconButton label="Mark as spam" disabled={busy} onClick={() => bulk('spam', selectedIds, (n) => `${n} marked as spam.`)}>
                      <ShieldAlert className="h-4 w-4" aria-hidden />
                    </IconButton>
                  )}
                  <IconButton label="Delete" disabled={busy} onClick={() => setConfirm({ ids: selectedIds })}>
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </IconButton>
                  <button type="button" className="admin-btn admin-btn-ghost admin-btn-sm ml-auto" onClick={() => setSelected(new Set())}>
                    Clear
                  </button>
                </div>
              ) : (
                <span className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                  {data?.total ?? 0} {data?.total === 1 ? 'message' : 'messages'} · press J / K to move through them
                </span>
              )}
            </div>
          )}

          {isLoading ? (
            <div className="space-y-2 p-3" aria-busy="true">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div>
              <EmptyState
                icon={Inbox}
                title={debouncedQ ? 'No matches' : EMPTY[tab]?.title}
                description={debouncedQ ? 'Try a different name, email or word.' : EMPTY[tab]?.description}
              />
            </div>
          ) : (
            <ul className="divide-y divide-[color:var(--admin-border)]">
              {items.map((m) => {
                const isOpen = m.id === openId;
                const isNew = m.status === 'NEW';
                return (
                  <li key={m.id} className={`flex items-start gap-3 px-4 py-3 transition-colors hover:bg-[color:var(--admin-bg-muted)] ${isOpen ? 'bg-[color:var(--admin-bg-muted)]' : ''}`}>
                    <input
                      type="checkbox"
                      className="mt-2.5 h-4 w-4 shrink-0 accent-[color:var(--admin-accent)]"
                      checked={selected.has(m.id)}
                      onChange={() => toggle(m.id)}
                      aria-label={`Select message from ${m.name}`}
                    />
                    <button type="button" onClick={() => select(m.id)} className="flex min-w-0 flex-1 items-start gap-3 text-left" aria-current={isOpen ? 'true' : undefined}>
                      <Avatar name={m.name} highlight={isNew} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className={`truncate ${isNew ? 'font-semibold' : 'font-medium'} text-[color:var(--admin-fg)]`} style={{ fontSize: 'var(--admin-text-sm)' }}>
                            {m.name}
                          </span>
                          <span className="flex shrink-0 items-center gap-1.5 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                            {m.status === 'REPLIED' && <Reply className="h-3 w-3" aria-label="Replied" />}
                            {isNew && <span className="h-2 w-2 rounded-full bg-[color:var(--admin-accent)]" aria-label="Unread" />}
                            {listTime(m.createdAt)}
                          </span>
                        </span>
                        <span className={`block truncate ${isNew ? 'font-medium text-[color:var(--admin-fg)]' : 'text-[color:var(--admin-fg-secondary)]'}`} style={{ fontSize: 'var(--admin-text-sm)' }}>
                          {m.subject}
                        </span>
                        <span className="block truncate text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                          {m.message}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[color:var(--admin-border)] px-4 py-2" style={{ fontSize: 'var(--admin-text-sm)' }}>
              <button className="admin-btn admin-btn-ghost admin-btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </button>
              <span className="text-[color:var(--admin-fg-muted)]">
                Page {page} of {totalPages}
              </span>
              <button className="admin-btn admin-btn-ghost admin-btn-sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </button>
            </div>
          )}
        </Surface>

        {/* Reading pane */}
        <div className={`self-start ${openId ? '' : 'hidden lg:block'}`}>
          <Surface className={`min-h-[320px] ${!openId ? 'border-0 bg-transparent shadow-none' : ''}`}>
            {!openId ? (
              <EmptyState icon={Mail} title="Select a message" description="Pick a message on the left to read it and reply." />
            ) : detailLoading && !msg ? (
              <div className="space-y-3" aria-busy="true">
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-32 w-full" />
              </div>
            ) : !msg ? (
              <EmptyState title="Message not found" description="It may have been deleted." action={<button type="button" className="admin-btn admin-btn-secondary" onClick={() => select(null)}>Back to messages</button>} />
            ) : (
              <article>
                <div className="mb-4 flex items-center gap-1 lg:hidden">
                  <button type="button" className="admin-btn admin-btn-ghost admin-btn-sm -ml-2" onClick={() => select(null)}>
                    <ArrowLeft className="h-4 w-4" aria-hidden /> All messages
                  </button>
                </div>

                <header className="flex items-start gap-3">
                  <Avatar name={msg.name} />
                  <div className="min-w-0 flex-1">
                    <h2 className="break-words font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-lg)' }}>
                      {msg.subject}
                    </h2>
                    <p className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                      <span className="font-medium text-[color:var(--admin-fg)]">{msg.name}</span> ·{' '}
                      <a className="text-[color:var(--admin-accent)] hover:underline" href={`mailto:${msg.email}`}>
                        {msg.email}
                      </a>
                      <button type="button" onClick={copyEmail} className="ml-1.5 inline-flex align-middle text-[color:var(--admin-fg-muted)] hover:text-[color:var(--admin-fg)]" aria-label="Copy email address" title="Copy email address">
                        <Copy className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </p>
                    <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }} title={new Date(msg.createdAt).toLocaleString()}>
                      Received {ago(msg.createdAt)} · {new Date(msg.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <StatusPill tone={STATUS_TONE[msg.status]}>{STATUS_LABEL[msg.status] || msg.status}</StatusPill>
                    <div className="ml-1 hidden items-center sm:flex">
                      <IconButton label="Previous message (K)" disabled={index <= 0} onClick={() => select(items[index - 1].id)}>
                        <ChevronUp className="h-4 w-4" aria-hidden />
                      </IconButton>
                      <IconButton label="Next message (J)" disabled={index < 0 || index >= items.length - 1} onClick={() => select(items[index + 1].id)}>
                        <ChevronDown className="h-4 w-4" aria-hidden />
                      </IconButton>
                    </div>
                  </div>
                </header>

                <p className="mt-5 whitespace-pre-wrap break-words rounded-xl bg-[color:var(--admin-bg-muted)] p-4 leading-relaxed text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base, 0.9375rem)' }}>
                  {msg.message}
                </p>

                {Array.isArray(msg.spamSignals) && msg.spamSignals.length > 0 && (
                  <p className="mt-3 rounded-md bg-[color:var(--admin-warning-subtle)] px-3 py-2 text-[color:var(--admin-warning)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                    This message looked suspicious ({msg.spamSignals.join(', ')}). Check it before replying.
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <a
                    href={replyLink(msg)}
                    className="admin-btn admin-btn-primary"
                    onClick={() => msg.status !== 'REPLIED' && setStatus(msg, 'REPLIED', { undo: false, message: 'Marked as replied.' })}
                  >
                    <Reply className="h-4 w-4" aria-hidden /> Reply by email
                  </a>
                  {msg.status !== 'REPLIED' && (
                    <Button variant="secondary" disabled={busy} onClick={() => setStatus(msg, 'REPLIED', { message: 'Marked as replied.' })}>
                      <CheckCheck className="h-4 w-4" aria-hidden /> Mark replied
                    </Button>
                  )}
                  <span className="ml-auto flex items-center gap-1">
                    {msg.status !== 'NEW' && (
                      <IconButton label="Mark as unread" disabled={busy} onClick={() => setStatus(msg, 'NEW', { undo: false, message: 'Marked as unread.' })}>
                        <Mail className="h-4 w-4" aria-hidden />
                      </IconButton>
                    )}
                    {msg.status !== 'ARCHIVED' && (
                      <IconButton id="msg-archive" label="Archive (E)" disabled={busy} onClick={() => setStatus(msg, 'ARCHIVED', { message: 'Archived.', leave: tab !== 'ARCHIVED' })}>
                        <Archive className="h-4 w-4" aria-hidden />
                      </IconButton>
                    )}
                    {msg.status === 'SPAM' ? (
                      <IconButton label="Not spam" disabled={busy} onClick={() => setStatus(msg, 'READ', { message: 'Moved back to the inbox.', leave: true })}>
                        <ShieldCheck className="h-4 w-4" aria-hidden />
                      </IconButton>
                    ) : (
                      <IconButton label="Mark as spam" disabled={busy} onClick={() => setStatus(msg, 'SPAM', { message: 'Marked as spam.', leave: true })}>
                        <ShieldAlert className="h-4 w-4" aria-hidden />
                      </IconButton>
                    )}
                    <IconButton label="Delete" disabled={busy} onClick={() => setConfirm({ ids: [msg.id], from: msg })}>
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </IconButton>
                  </span>
                </div>

                <section className="mt-6 border-t border-[color:var(--admin-border)] pt-4" aria-labelledby="notes-h">
                  <h3 id="notes-h" className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                    Team notes
                    <span className="ml-2 font-normal text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                      Only your staff can see these
                    </span>
                  </h3>
                  {Array.isArray(msg.notes) && msg.notes.length > 0 && (
                    <ul className="mt-2 space-y-2">
                      {msg.notes.map((n, i) => (
                        <li key={i} className="rounded-lg bg-[color:var(--admin-warning-subtle)] p-3" style={{ fontSize: 'var(--admin-text-sm)' }}>
                          <p className="whitespace-pre-wrap break-words text-[color:var(--admin-fg)]">{n.text}</p>
                          <p className="mt-1 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                            {n.by} · {new Date(n.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                  <form
                    className="mt-3 flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      addNote();
                    }}
                  >
                    <input
                      className="admin-input flex-1"
                      placeholder="Add a note, for example “Called on Monday”"
                      aria-label="Add a team note"
                      value={note}
                      maxLength={5000}
                      onChange={(e) => setNote(e.target.value)}
                    />
                    <Button type="submit" variant="secondary" disabled={!note.trim()} loading={busy && Boolean(note.trim())}>
                      Add note
                    </Button>
                  </form>
                </section>

                {(msg.locale || msg.landingPath || msg.referrer) && (
                  <div className="mt-4">
                    <button type="button" className="text-[color:var(--admin-fg-muted)] hover:text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-xs)' }} onClick={() => setShowDetails((v) => !v)} aria-expanded={showDetails}>
                      {showDetails ? 'Hide' : 'Show'} where it came from
                    </button>
                    {showDetails && (
                      <dl className="mt-2 grid gap-1 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                        {msg.landingPath && (
                          <div>
                            <dt className="inline text-[color:var(--admin-fg-muted)]">Sent from page: </dt>
                            <dd className="inline">{msg.landingPath}</dd>
                          </div>
                        )}
                        {msg.locale && (
                          <div>
                            <dt className="inline text-[color:var(--admin-fg-muted)]">Language: </dt>
                            <dd className="inline">{msg.locale.toUpperCase()}</dd>
                          </div>
                        )}
                        {msg.referrer && (
                          <div className="break-all">
                            <dt className="inline text-[color:var(--admin-fg-muted)]">Referrer: </dt>
                            <dd className="inline">{msg.referrer}</dd>
                          </div>
                        )}
                      </dl>
                    )}
                  </div>
                )}
              </article>
            )}
          </Surface>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.ids?.length > 1 ? `Delete ${confirm.ids.length} messages?` : 'Delete this message?'}
        description="This removes it for good. If you may need it later, archive it instead."
        confirmLabel="Delete"
        destructive
        loading={busy}
        onConfirm={confirmDelete}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}

// useSearchParams needs a Suspense boundary
export default function AdminMessagesPage() {
  return (
    <Suspense fallback={null}>
      <MessagesInner />
    </Suspense>
  );
}
