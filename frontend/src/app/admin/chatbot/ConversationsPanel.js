'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowLeft, Bot, GraduationCap, Headset, MessagesSquare, Send, ThumbsDown, ThumbsUp } from 'lucide-react';
import useAdminData from '@/hooks/useAdminData';
import ChatMarkdown from '@/components/chat/ChatMarkdown';
import { Avatar, listTime } from '@/components/admin/inboxParts';
import { Button, EmptyState, ErrorState, SearchInput, SegmentedControl, Skeleton, StatusPill, Surface } from '@/components/admin/ui';
import { BASE, send, timeAgo } from './api';

const FILTERS = [
  { value: 'team', label: 'Needs a person' },
  { value: 'unhelpful', label: 'Not helpful' },
  { value: 'all', label: 'All' },
];
const EMPTY = {
  team: { title: 'Nobody is waiting', description: 'When a visitor taps “Talk to our team” in the chat, the conversation appears here.' },
  unhelpful: { title: 'No complaints', description: 'Conversations where a visitor marked a reply not helpful are listed here.' },
  all: { title: 'No conversations yet', description: 'Chats from your website are listed here.' },
};
const STATUS = { WAITING: { label: 'Waiting', tone: 'warning' }, TEAM: { label: 'You are replying', tone: 'accent' } };
const LAST_BY = { assistant: 'Assistant: ', team: 'You: ' };

const sm = { fontSize: 'var(--admin-text-sm)' };
const xs = { fontSize: 'var(--admin-text-xs)' };
const displayName = (c) => c.name || 'Website visitor';

function Bubble({ m, visitor, question, onTeach }) {
  if (m.role === 'notice') {
    return (
      <li className="px-6 text-center text-[color:var(--admin-fg-muted)]" style={xs}>
        {m.content}
      </li>
    );
  }
  const ours = m.role !== 'user';
  const team = m.role === 'team';
  const weak = m.role === 'assistant' && !m.form && (m.status === 'not_covered' || m.confidence === 'low');
  return (
    <li className={`flex ${ours ? 'justify-end' : 'justify-start'}`}>
      <div className="max-w-[88%] space-y-1 sm:max-w-[80%]">
        <p className={`flex items-center gap-1.5 text-[color:var(--admin-fg-muted)] ${ours ? 'justify-end' : ''}`} style={xs}>
          {m.role === 'assistant' && <Bot className="h-3 w-3" aria-hidden />}
          {team ? m.by || 'Team' : ours ? 'Assistant' : visitor} · {listTime(m.at)}
        </p>
        <div
          className={`break-words rounded-xl px-3.5 py-2.5 text-[color:var(--admin-fg)] ${
            team ? 'bg-[color:var(--admin-accent-subtle)]' : ours ? 'border border-[color:var(--admin-border)] bg-[color:var(--admin-bg-elevated)]' : 'bg-[color:var(--admin-bg-muted)]'
          }`}
          style={{ ...sm, lineHeight: 1.6 }}
        >
          {m.role === 'assistant' ? <ChatMarkdown text={m.content} /> : <p className="whitespace-pre-wrap">{m.content}</p>}
        </div>
        {m.role === 'assistant' && question && !m.form && (
          <div className="flex items-center justify-end gap-2">
            {weak && <StatusPill tone="warning">Could not answer well</StatusPill>}
            <button type="button" onClick={() => onTeach(question)} className="inline-flex min-h-8 items-center gap-1 rounded-md px-1.5 font-medium text-[color:var(--admin-fg-muted)] hover:text-[color:var(--admin-accent)]" style={xs}>
              <GraduationCap className="h-3.5 w-3.5" aria-hidden />
              Teach a better answer
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

function Conversation({ id, onBack, onChanged, onTeach }) {
  const url = `${BASE}/conversations/${id}`;
  const { data, error, isLoading, refresh, mutate } = useAdminData(url, { refreshInterval: 4000, revalidateOnMount: true, revalidateOnFocus: true, keepPreviousData: false, dedupingInterval: 1000 });
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(null);
  const scroller = useRef(null);
  const c = data?.conversation;
  const messages = c?.messages;
  const total = messages?.length || 0;

  // Opening it marks it as seen, so the list and the menu badge follow.
  useEffect(() => {
    if (total) onChanged();
  }, [total, onChanged]);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [total]);

  async function run(action, body, fallback) {
    setBusy(action);
    try {
      await send('POST', `/conversations/${id}/${action}`, body, fallback);
      await mutate();
      onChanged();
      return true;
    } catch (e) {
      toast.error(e.message);
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function reply(e) {
    e?.preventDefault();
    const message = text.trim();
    if (!message || busy) return;
    if (await run('reply', { message }, 'Your reply was not sent')) setText('');
  }

  if (error && !c) return <ErrorState message={error.status === 404 ? 'This conversation is no longer available.' : 'Could not open this conversation.'} onRetry={refresh} />;
  if (isLoading || !c) {
    return (
      <Surface>
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-48" />
        </div>
      </Surface>
    );
  }

  const visitor = displayName(c);
  const person = c.status === 'TEAM';
  let question = null;
  return (
    <Surface className="flex h-[min(74vh,720px)] flex-col !p-0">
      <header className="flex flex-wrap items-center gap-3 border-b border-[color:var(--admin-border)] px-4 py-3">
        <span className="lg:hidden">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={onBack} aria-label="Back to all chats">
            <ArrowLeft className="h-4 w-4" aria-hidden />
          </Button>
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base)' }}>
              {visitor}
            </h2>
            {STATUS[c.status] && <StatusPill tone={STATUS[c.status].tone}>{person && c.teamName ? `${c.teamName} is replying` : STATUS[c.status].label}</StatusPill>}
            {c.rating < 0 && <ThumbsDown className="h-3.5 w-3.5 text-[color:var(--admin-danger)]" aria-label="Marked not helpful" />}
            {c.rating > 0 && <ThumbsUp className="h-3.5 w-3.5 text-[color:var(--admin-success)]" aria-label="Marked helpful" />}
          </div>
          <p className="flex flex-wrap items-center gap-x-2 text-[color:var(--admin-fg-muted)]" style={xs}>
            <span className="inline-flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${c.online ? 'bg-emerald-500' : 'bg-[color:var(--admin-border-strong)]'}`} aria-hidden />
              {c.online ? 'In the chat now' : 'Not in the chat now'}
            </span>
            {c.email && (
              <a href={`mailto:${c.email}`} className="text-[color:var(--admin-accent)] hover:underline">
                {c.email}
              </a>
            )}
          </p>
        </div>
        {person ? (
          <Button size="sm" variant="secondary" loading={busy === 'hand-back'} disabled={Boolean(busy)} onClick={() => run('hand-back', {}, 'Could not hand back the chat')}>
            {busy !== 'hand-back' && <Bot className="h-3.5 w-3.5" aria-hidden />}
            Hand back to assistant
          </Button>
        ) : (
          <Button size="sm" loading={busy === 'take-over'} disabled={Boolean(busy)} onClick={() => run('take-over', {}, 'Could not take over the chat')}>
            {busy !== 'take-over' && <Headset className="h-3.5 w-3.5" aria-hidden />}
            Take over
          </Button>
        )}
      </header>

      <ol ref={scroller} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4" aria-label="Conversation" tabIndex={0}>
        {messages.map((m) => {
          if (m.role === 'user') question = m.content;
          return <Bubble key={m.id} m={m} visitor={visitor} question={question} onTeach={onTeach} />;
        })}
      </ol>

      <form onSubmit={reply} className="border-t border-[color:var(--admin-border)] p-3">
        <div className="flex items-end gap-2">
          <textarea
            className="admin-input min-h-[2.75rem] flex-1 resize-none"
            rows={2}
            maxLength={3000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) reply(e);
            }}
            placeholder={`Write to ${c.name ? c.name.split(' ')[0] : 'this visitor'}…`}
            aria-label="Your reply"
          />
          <Button type="submit" loading={busy === 'reply'} disabled={!text.trim() || Boolean(busy)}>
            {busy !== 'reply' && <Send className="h-4 w-4" aria-hidden />}
            Send
          </Button>
        </div>
        <p className="mt-1.5 text-[color:var(--admin-fg-muted)]" style={xs}>
          {person ? 'The assistant stays silent until you hand the chat back.' : 'Sending a reply takes over the chat, and the assistant goes silent.'}{' '}
          {c.email ? 'If they leave, your reply is emailed to them.' : c.online ? '' : 'They left no email, so they only see your reply if they come back.'}
        </p>
      </form>
    </Surface>
  );
}

export default function ConversationsPanel({ openId, filter, onSelect, onFilter, onChanged, onTeach }) {
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => {
      setTerm(q.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const url = useMemo(() => `${BASE}/conversations?${new URLSearchParams({ filter, page: String(page), ...(term ? { q: term } : {}) })}`, [filter, page, term]);
  const { data, error, isLoading, mutate } = useAdminData(url, { refreshInterval: 10_000, revalidateOnFocus: true, dedupingInterval: 1000 });
  const items = data?.items;
  const pages = Math.max(1, Math.ceil((data?.total || 0) / (data?.pageSize || 20)));

  const changed = useCallback(() => {
    mutate();
    onChanged();
  }, [mutate, onChanged]);

  const options = FILTERS.map((f) => (f.value === 'team' && data?.waiting ? { ...f, count: data.waiting } : f));

  return (
    <div>
      <div className={`mb-4 flex-col gap-2 sm:flex-row sm:items-center ${openId ? 'hidden lg:flex' : 'flex'}`}>
        <SegmentedControl
          label="Which conversations"
          options={options}
          value={filter}
          onChange={(v) => {
            setPage(1);
            onFilter(v);
          }}
        />
        <SearchInput value={q} onChange={setQ} placeholder="Search name, email or text" className="w-full sm:ml-auto sm:w-72" aria-label="Search conversations" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(280px,2fr)_3fr]">
        <div className={`min-w-0 self-start ${openId ? 'hidden lg:block' : ''}`}>
          {error && !items ? (
            <ErrorState message="Could not load the conversations." onRetry={() => mutate()} />
          ) : isLoading || !items ? (
            <div className="space-y-2" aria-busy="true">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : !items.length ? (
            <EmptyState icon={MessagesSquare} title={term ? 'No matches' : EMPTY[filter].title} description={term ? 'Try a different name, email or word.' : EMPTY[filter].description} />
          ) : (
            <Surface className="!p-0">
              <ul className="divide-y divide-[color:var(--admin-border)]">
                {items.map((c) => {
                  const attention = c.unread || c.status === 'WAITING';
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => onSelect(c.id)}
                        aria-current={c.id === openId ? 'true' : undefined}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-[color:var(--admin-bg-muted)] ${c.id === openId ? 'bg-[color:var(--admin-bg-muted)]' : ''}`}
                      >
                        <Avatar name={displayName(c)} highlight={attention} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className={`flex min-w-0 items-center gap-1.5 text-[color:var(--admin-fg)] ${attention ? 'font-semibold' : 'font-medium'}`} style={sm}>
                              <span className="truncate">{displayName(c)}</span>
                              {c.online && <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" role="img" aria-label="In the chat now" />}
                            </span>
                            <span className="shrink-0 text-[color:var(--admin-fg-muted)]" style={xs}>
                              {listTime(c.lastMessageAt)}
                            </span>
                          </span>
                          <span className="line-clamp-2 break-words text-[color:var(--admin-fg-secondary)]" style={xs}>
                            {c.last ? `${LAST_BY[c.last.role] || ''}${c.last.content.replace(/\*\*/g, '')}` : ''}
                          </span>
                          {c.status === 'WAITING' && (
                            <span className="mt-1 block font-medium text-[color:var(--admin-warning)]" style={xs}>
                              Asked for your team {timeAgo(c.requestedAt)}
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {pages > 1 && (
                <div className="flex items-center justify-between border-t border-[color:var(--admin-border)] px-3 py-2" style={sm}>
                  <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                    Previous
                  </Button>
                  <span className="text-[color:var(--admin-fg-muted)]">
                    Page {page} of {pages}
                  </span>
                  <Button variant="ghost" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
                    Next
                  </Button>
                </div>
              )}
            </Surface>
          )}
        </div>

        <div className={`min-w-0 ${openId ? '' : 'hidden lg:block'}`}>
          {openId ? (
            <Conversation key={openId} id={openId} onBack={() => onSelect(null)} onChanged={changed} onTeach={onTeach} />
          ) : (
            <EmptyState icon={MessagesSquare} title="Choose a conversation" description="Read the whole chat and reply in it." />
          )}
        </div>
      </div>
    </div>
  );
}
