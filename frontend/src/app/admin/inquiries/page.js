'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { ArrowLeft, ArrowRight, Ban, Check, ChevronDown, ChevronUp, Copy, ExternalLink, Inbox, MessageCircle, Phone, Reply, ShieldAlert, XCircle } from 'lucide-react';
import useAdminData from '@/hooks/useAdminData';
import {
  Button,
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
import { Avatar, ago, createApi, listTime } from '@/components/admin/inboxParts';

const API = '/api/inquiries';
const call = createApi(API);

/** The journey of a traveller, in order. Closed and Spam sit outside it. */
const STAGES = [
  { value: 'NEW', label: 'New', next: 'Mark as contacted' },
  { value: 'CONTACTED', label: 'Contacted', next: 'Mark quote sent' },
  { value: 'QUOTED', label: 'Quote sent', next: 'Mark deposit paid' },
  { value: 'DEPOSIT_PAID', label: 'Deposit paid', next: 'Mark as confirmed' },
  { value: 'CONFIRMED', label: 'Confirmed', next: null },
];
const LABEL = { ...Object.fromEntries(STAGES.map((s) => [s.value, s.label])), CLOSED: 'Closed', SPAM: 'Spam' };
const TONE = { NEW: 'accent', CONTACTED: 'warning', QUOTED: 'warning', DEPOSIT_PAID: 'success', CONFIRMED: 'success', CLOSED: 'neutral', SPAM: 'danger' };
const ACTIVE = ['NEW', 'CONTACTED', 'QUOTED', 'DEPOSIT_PAID'];
const TRACKING_EMAIL = 'whatsapp@track.local'; // anonymous "WhatsApp clicked" pings, not real enquiries

const EMPTY = {
  ACTIVE: { title: 'No open enquiries', description: 'When a traveller sends the enquiry form, they will appear here.' },
  NEW: { title: 'No new enquiries', description: 'Everyone has had a first reply.' },
  CONTACTED: { title: 'Nobody in this step', description: 'Travellers you have replied to will be listed here.' },
  QUOTED: { title: 'No quotes out', description: 'Travellers who have been sent a quote will be listed here.' },
  DEPOSIT_PAID: { title: 'No deposits yet', description: 'Travellers who have paid a deposit will be listed here.' },
  CONFIRMED: { title: 'Nothing confirmed yet', description: 'Confirmed bookings will be listed here.' },
  CLOSED: { title: 'Nothing closed', description: 'Enquiries that did not go ahead can be closed to keep the list tidy.' },
  SPAM: { title: 'No spam', description: 'Enquiries marked as spam are held here.' },
};

function waitingDays(item) {
  if (item.status !== 'NEW') return 0;
  return Math.floor((Date.now() - new Date(item.createdAt).getTime()) / 86400000);
}

function replyLink(item) {
  const first = String(item.name || '').split(' ')[0] || 'there';
  const trek = item.trek?.title;
  const body = `Hi ${first},\n\nThank you for your interest${trek ? ` in ${trek}` : ''}.\n\n\n\nBest regards`;
  const subject = trek ? `Your enquiry about ${trek}` : 'Your trekking enquiry';
  return `mailto:${item.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function Pipeline({ status, disabled, onPick }) {
  const current = STAGES.findIndex((s) => s.value === status);
  return (
    <ol className="flex flex-wrap gap-1.5" aria-label="Enquiry progress">
      {STAGES.map((s, i) => {
        const done = current >= 0 && i < current;
        const here = i === current;
        return (
          <li key={s.value}>
            <button
              type="button"
              disabled={disabled}
              aria-current={here ? 'step' : undefined}
              onClick={() => !here && onPick(s.value)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-medium transition-colors disabled:opacity-60 ${
                here
                  ? 'border-transparent bg-[color:var(--admin-accent)] text-[color:var(--admin-accent-fg)]'
                  : done
                    ? 'border-transparent bg-[color:var(--admin-success-subtle)] text-[color:var(--admin-success)]'
                    : 'border-[color:var(--admin-border-strong)] text-[color:var(--admin-fg-secondary)] hover:bg-[color:var(--admin-bg-muted)]'
              }`}
              style={{ fontSize: 'var(--admin-text-xs)' }}
            >
              {done ? <Check className="h-3 w-3" aria-hidden /> : <span className="tabular-nums opacity-70">{i + 1}</span>}
              {s.label}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

export default function InquiriesAdminPage() {
  const { data, error, isLoading, refresh, mutate } = useAdminData(API, { refreshInterval: 30_000 });
  const [tab, setTab] = useState('ACTIVE');
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [showSource, setShowSource] = useState(false);

  const all = useMemo(() => (data?.items || []).filter((i) => i.email !== TRACKING_EMAIL), [data]);
  const clicks = (data?.items || []).length - all.length;

  const counts = useMemo(() => {
    const c = { ACTIVE: 0 };
    for (const i of all) {
      c[i.status] = (c[i.status] || 0) + 1;
      if (ACTIVE.includes(i.status)) c.ACTIVE += 1;
    }
    return c;
  }, [all]);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter((i) => {
      if (tab === 'ACTIVE' ? !ACTIVE.includes(i.status) : i.status !== tab) return false;
      if (!needle) return true;
      return `${i.name} ${i.email} ${i.phone || ''} ${i.message || ''} ${i.trek?.title || ''}`.toLowerCase().includes(needle);
    });
  }, [all, tab, q]);

  const item = all.find((i) => i.id === openId) || null;
  const index = visible.findIndex((i) => i.id === openId);

  const select = useCallback((id) => {
    setOpenId(id);
    setNote('');
    setShowSource(false);
  }, []);

  const replaceItem = useCallback(
    (updated) =>
      mutate((cur) => (cur ? { ...cur, items: cur.items.map((i) => (i.id === updated.id ? { ...i, ...updated } : i)) } : cur), { revalidate: false }),
    [mutate],
  );

  async function setStatus(it, status, message) {
    const previous = it.status;
    if (previous === status) return;
    setBusy(true);
    try {
      const out = await call('PATCH', `/${it.id}`, { status });
      replaceItem(out.item);
      toast(
        (t) => (
          <span className="flex items-center gap-3">
            {message || `Moved to ${LABEL[status]}.`}
            <button
              type="button"
              className="font-semibold text-[color:var(--admin-accent)] underline"
              onClick={async () => {
                toast.dismiss(t.id);
                try {
                  const back = await call('PATCH', `/${it.id}`, { status: previous });
                  replaceItem(back.item);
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
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function addNote() {
    const text = note.trim();
    if (!text || !item) return;
    setBusy(true);
    try {
      const out = await call('PATCH', `/${item.id}`, { note: text });
      replaceItem(out.item);
      setNote('');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function copy(text, what) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${what} copied.`);
    } catch {
      toast.error('Could not copy. Select it instead.');
    }
  }

  // J / K keys move through the list (ignored while typing)
  const stateRef = useRef({});
  stateRef.current = { visible, index };
  useEffect(() => {
    function onKey(e) {
      const t = e.target;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return;
      const { visible: list, index: i } = stateRef.current;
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
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [select]);

  const tabs = [
    { value: 'ACTIVE', label: 'Active', count: counts.ACTIVE },
    { value: 'NEW', label: 'New', count: counts.NEW || 0 },
    { value: 'CONTACTED', label: 'Contacted', count: counts.CONTACTED || 0 },
    { value: 'QUOTED', label: 'Quoted', count: counts.QUOTED || 0 },
    { value: 'DEPOSIT_PAID', label: 'Deposit paid', count: counts.DEPOSIT_PAID || 0 },
    { value: 'CONFIRMED', label: 'Confirmed', count: counts.CONFIRMED || 0 },
    { value: 'CLOSED', label: 'Closed', count: counts.CLOSED || 0 },
    { value: 'SPAM', label: 'Spam', count: counts.SPAM || 0 },
  ];

  const nextStage = item ? STAGES.find((s) => s.value === item.status)?.next : null;
  const nextValue = item && nextStage ? STAGES[STAGES.findIndex((s) => s.value === item.status) + 1].value : null;
  const listEmpty = !isLoading && visible.length === 0;
  const stale = counts.NEW ? all.filter((i) => waitingDays(i) >= 1).length : 0;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Inquiries"
        description="Travellers who asked about a trek. Reply quickly, then move each one along until the trip is confirmed."
      />

      {stale > 0 && (
        <div className="mb-4 flex items-center gap-2 rounded-lg bg-[color:var(--admin-warning-subtle)] px-4 py-2.5 text-[color:var(--admin-warning)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden />
          <span className="flex-1">
            {stale} new {stale === 1 ? 'enquiry has' : 'enquiries have'} been waiting for more than a day. A quick reply wins bookings.
          </span>
          <button type="button" className="font-semibold underline" onClick={() => setTab('NEW')}>
            Show them
          </button>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SegmentedControl
          label="Enquiry stages"
          options={tabs}
          value={tab}
          onChange={(v) => {
            setTab(v);
            setOpenId(null);
          }}
        />
        <SearchInput value={q} onChange={setQ} placeholder="Search name, email, trek or text" className="w-full sm:w-72" aria-label="Search enquiries" />
      </div>

      {error && <ErrorState message="Could not load enquiries." onRetry={refresh} />}

      <div className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr]">
        {/* List */}
        <Surface className={`self-start p-0 ${openId ? 'hidden lg:block' : ''} ${listEmpty ? 'border-0 bg-transparent shadow-none' : ''}`}>
          {isLoading ? (
            <div className="space-y-2 p-3" aria-busy="true">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : listEmpty ? (
            <EmptyState icon={Inbox} title={q ? 'No matches' : EMPTY[tab].title} description={q ? 'Try a different name, email, trek or word.' : EMPTY[tab].description} />
          ) : (
            <>
              <p className="border-b border-[color:var(--admin-border)] px-4 py-2.5 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                {visible.length} {visible.length === 1 ? 'enquiry' : 'enquiries'} · press J / K to move through them
              </p>
              <ul className="divide-y divide-[color:var(--admin-border)]">
                {visible.map((i) => {
                  const isOpen = i.id === openId;
                  const isNew = i.status === 'NEW';
                  const days = waitingDays(i);
                  return (
                    <li key={i.id}>
                      <button
                        type="button"
                        onClick={() => select(i.id)}
                        aria-current={isOpen ? 'true' : undefined}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-[color:var(--admin-bg-muted)] ${isOpen ? 'bg-[color:var(--admin-bg-muted)]' : ''}`}
                      >
                        <Avatar name={i.name} highlight={isNew} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className={`truncate ${isNew ? 'font-semibold' : 'font-medium'} text-[color:var(--admin-fg)]`} style={{ fontSize: 'var(--admin-text-sm)' }}>
                              {i.name}
                            </span>
                            <span className="shrink-0 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                              {listTime(i.createdAt)}
                            </span>
                          </span>
                          <span className="block truncate text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                            {i.trek?.title || 'General enquiry'}
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-1.5">
                            <StatusPill tone={TONE[i.status]}>{LABEL[i.status]}</StatusPill>
                            {days >= 1 && <StatusPill tone="warning">Waiting {days}d</StatusPill>}
                            {i.whatsappClicked && <StatusPill tone="success">WhatsApp</StatusPill>}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </Surface>

        {/* Reading pane */}
        <div className={`self-start ${openId ? '' : 'hidden lg:block'}`}>
          <Surface className={`min-h-[320px] ${!item ? 'border-0 bg-transparent shadow-none' : ''}`}>
            {!item ? (
              <EmptyState icon={Inbox} title="Select an enquiry" description="Pick someone on the left to read their message and move them along." />
            ) : (
              <article>
                <div className="mb-4 lg:hidden">
                  <button type="button" className="admin-btn admin-btn-ghost admin-btn-sm -ml-2" onClick={() => select(null)}>
                    <ArrowLeft className="h-4 w-4" aria-hidden /> All enquiries
                  </button>
                </div>

                <header className="flex items-start gap-3">
                  <Avatar name={item.name} />
                  <div className="min-w-0 flex-1">
                    <h2 className="break-words font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-lg)' }}>
                      {item.name}
                    </h2>
                    <p className="text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                      <a className="text-[color:var(--admin-accent)] hover:underline" href={`mailto:${item.email}`}>
                        {item.email}
                      </a>
                      <button type="button" onClick={() => copy(item.email, 'Email address')} className="ml-1.5 inline-flex align-middle text-[color:var(--admin-fg-muted)] hover:text-[color:var(--admin-fg)]" aria-label="Copy email address" title="Copy email address">
                        <Copy className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </p>
                    <p className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                      Sent {ago(item.createdAt)} · {new Date(item.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                      {item.travelerCountry ? ` · ${item.travelerCountry}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <StatusPill tone={TONE[item.status]}>{LABEL[item.status]}</StatusPill>
                    <div className="ml-1 hidden items-center sm:flex">
                      <IconButton label="Previous (K)" disabled={index <= 0} onClick={() => select(visible[index - 1].id)}>
                        <ChevronUp className="h-4 w-4" aria-hidden />
                      </IconButton>
                      <IconButton label="Next (J)" disabled={index < 0 || index >= visible.length - 1} onClick={() => select(visible[index + 1].id)}>
                        <ChevronDown className="h-4 w-4" aria-hidden />
                      </IconButton>
                    </div>
                  </div>
                </header>

                <dl className="mt-4 grid gap-3 sm:grid-cols-2" style={{ fontSize: 'var(--admin-text-sm)' }}>
                  <div className="rounded-lg border border-[color:var(--admin-border)] px-3 py-2">
                    <dt className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                      Interested in
                    </dt>
                    <dd className="font-medium text-[color:var(--admin-fg)]">
                      {item.trek ? (
                        <a href={`/treks/${item.trek.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-[color:var(--admin-accent)]">
                          {item.trek.title} <ExternalLink className="h-3 w-3" aria-hidden />
                        </a>
                      ) : (
                        'General enquiry'
                      )}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-[color:var(--admin-border)] px-3 py-2">
                    <dt className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                      Phone
                    </dt>
                    <dd className="flex flex-wrap items-center gap-2 font-medium text-[color:var(--admin-fg)]">
                      {item.phone ? (
                        <>
                          <a href={`tel:${item.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1 hover:text-[color:var(--admin-accent)]">
                            <Phone className="h-3.5 w-3.5" aria-hidden /> {item.phone}
                          </a>
                          <a href={`https://wa.me/${item.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[color:var(--admin-success)] hover:underline" style={{ fontSize: 'var(--admin-text-xs)' }}>
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden /> WhatsApp
                          </a>
                        </>
                      ) : (
                        <span className="font-normal text-[color:var(--admin-fg-muted)]">Not given</span>
                      )}
                    </dd>
                  </div>
                </dl>

                <p className="mt-4 whitespace-pre-wrap break-words rounded-xl bg-[color:var(--admin-bg-muted)] p-4 leading-relaxed text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base, 0.9375rem)' }}>
                  {item.message || <span className="text-[color:var(--admin-fg-muted)]">They did not write a message.</span>}
                </p>

                <section className="mt-5" aria-labelledby="progress-h">
                  <h3 id="progress-h" className="mb-2 font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                    Progress
                  </h3>
                  {!STAGES.some((s) => s.value === item.status) && (
                    <p className="mb-2 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                      This enquiry is {LABEL[item.status].toLowerCase()}. Pick a step to reopen it.
                    </p>
                  )}
                  <Pipeline status={item.status} disabled={busy} onPick={(v) => setStatus(item, v)} />
                </section>

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <a href={replyLink(item)} className="admin-btn admin-btn-primary" onClick={() => item.status === 'NEW' && setStatus(item, 'CONTACTED', 'Marked as contacted.')}>
                    <Reply className="h-4 w-4" aria-hidden /> Reply by email
                  </a>
                  {nextStage && (
                    <Button variant="secondary" disabled={busy} onClick={() => setStatus(item, nextValue)}>
                      {nextStage}
                      <ArrowRight className="h-4 w-4" aria-hidden />
                    </Button>
                  )}
                  <span className="ml-auto flex items-center gap-1">
                    {item.status !== 'CLOSED' && (
                      <IconButton label="Close enquiry (did not go ahead)" disabled={busy} onClick={() => setStatus(item, 'CLOSED', 'Enquiry closed.')}>
                        <XCircle className="h-4 w-4" aria-hidden />
                      </IconButton>
                    )}
                    {item.status === 'SPAM' ? (
                      <IconButton label="Not spam" disabled={busy} onClick={() => setStatus(item, 'NEW', 'Moved back to New.')}>
                        <Ban className="h-4 w-4" aria-hidden />
                      </IconButton>
                    ) : (
                      <IconButton label="Mark as spam" disabled={busy} onClick={() => setStatus(item, 'SPAM', 'Marked as spam.')}>
                        <ShieldAlert className="h-4 w-4" aria-hidden />
                      </IconButton>
                    )}
                  </span>
                </div>

                <section className="mt-6 border-t border-[color:var(--admin-border)] pt-4" aria-labelledby="inq-notes-h">
                  <h3 id="inq-notes-h" className="font-semibold text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
                    Team notes
                    <span className="ml-2 font-normal text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                      Only your staff can see these
                    </span>
                  </h3>
                  {Array.isArray(item.notes) && item.notes.length > 0 && (
                    <ul className="mt-2 space-y-2">
                      {item.notes.map((n, i) => (
                        <li key={i} className="rounded-lg bg-[color:var(--admin-warning-subtle)] p-3" style={{ fontSize: 'var(--admin-text-sm)' }}>
                          <p className="whitespace-pre-wrap break-words text-[color:var(--admin-fg)]">{n.text ?? String(n)}</p>
                          {n.at && (
                            <p className="mt-1 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                              {n.by} · {new Date(n.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                            </p>
                          )}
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
                      placeholder="Add a note, for example “Sent quote for 12 days”"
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

                <div className="mt-4">
                  <button type="button" className="text-[color:var(--admin-fg-muted)] hover:text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-xs)' }} onClick={() => setShowSource((v) => !v)} aria-expanded={showSource}>
                    {showSource ? 'Hide' : 'Show'} where they came from
                  </button>
                  {showSource && (
                    <dl className="mt-2 grid gap-1 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                      <div>
                        <dt className="inline text-[color:var(--admin-fg-muted)]">Page: </dt>
                        <dd className="inline">{item.landingPath || 'Unknown'}</dd>
                      </div>
                      <div>
                        <dt className="inline text-[color:var(--admin-fg-muted)]">Source: </dt>
                        <dd className="inline">{[item.utmSource, item.utmMedium, item.utmCampaign].filter(Boolean).join(' / ') || 'Direct or unknown'}</dd>
                      </div>
                      {item.referrer && (
                        <div className="break-all">
                          <dt className="inline text-[color:var(--admin-fg-muted)]">Referrer: </dt>
                          <dd className="inline">{item.referrer}</dd>
                        </div>
                      )}
                      {item.whatsappClicked && (
                        <div>
                          <dt className="inline text-[color:var(--admin-fg-muted)]">Also: </dt>
                          <dd className="inline">Tapped the WhatsApp button</dd>
                        </div>
                      )}
                    </dl>
                  )}
                </div>
              </article>
            )}
          </Surface>
        </div>
      </div>

      {clicks > 0 && (
        <p className="mt-4 text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
          {clicks} anonymous WhatsApp {clicks === 1 ? 'tap is' : 'taps are'} tracked separately and not listed here.
        </p>
      )}
    </div>
  );
}
