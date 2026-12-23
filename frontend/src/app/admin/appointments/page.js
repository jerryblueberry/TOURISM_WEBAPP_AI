'use client';

import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarCheck, CalendarClock, CheckCircle2, Mail, MessageCircle, Phone, RefreshCw, RotateCcw, UserX, XCircle } from 'lucide-react';
import useAdminData from '@/hooks/useAdminData';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FilterSelect,
  PageHeader,
  SearchInput,
  SegmentedControl,
  Skeleton,
  StatusPill,
  Surface,
} from '@/components/admin/ui';
import { createApi } from '@/components/admin/inboxParts';

const API = '/api/appointments/admin';
const call = createApi(API);

const KTM_OFFSET_MS = (5 * 60 + 45) * 60 * 1000;
const LABEL = { REQUESTED: 'Needs confirmation', CONFIRMED: 'Confirmed', COMPLETED: 'Completed', CANCELLED: 'Cancelled', NO_SHOW: 'No-show' };
const TONE = { REQUESTED: 'accent', CONFIRMED: 'success', COMPLETED: 'neutral', CANCELLED: 'neutral', NO_SHOW: 'warning' };
const SOURCE = { CHAT: 'Chat', WEB_FORM: 'Website form', ADMIN: 'Added by staff' };

const EMPTY = {
  upcoming: { title: 'No upcoming visits', description: 'Office visits booked through the chat or the website will appear here.' },
  requested: { title: 'Nothing waiting', description: 'Every booking request has been confirmed or declined.' },
  past: { title: 'No past visits yet', description: 'Visits that have already happened will be listed here.' },
  cancelled: { title: 'No cancelled visits', description: 'Cancelled and no-show visits will be listed here.' },
  all: { title: 'No appointments yet', description: 'When a traveller books an office visit, it appears here.' },
};

/** Date as YYYY-MM-DD in Nepal time. */
function ktmDay(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : new Date(d.getTime() + KTM_OFFSET_MS).toISOString().slice(0, 10);
}

function ktmTime(iso) {
  return new Date(iso).toLocaleTimeString('en-NP', { timeZone: 'Asia/Kathmandu', hour: 'numeric', minute: '2-digit' });
}

/** "Today", "Tomorrow", or "Fri, 26 Dec" for a Nepal-time day key. */
function dayHeading(key, todayKey) {
  const base = new Date(`${todayKey}T00:00:00Z`).getTime();
  const diff = Math.round((new Date(`${key}T00:00:00Z`).getTime() - base) / 86400000);
  const text = new Date(`${key}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  if (diff === 0) return { main: 'Today', sub: text };
  if (diff === 1) return { main: 'Tomorrow', sub: text };
  if (diff === -1) return { main: 'Yesterday', sub: text };
  return { main: text, sub: diff > 1 ? `In ${diff} days` : `${-diff} days ago` };
}

function waLink(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return null;
  return `https://wa.me/${digits.length === 10 ? `977${digits}` : digits}`;
}

function AppointmentRow({ item, busy, now, onSet, onCancel }) {
  const start = new Date(item.startsAt).getTime();
  const end = new Date(item.endsAt).getTime();
  const started = start <= now;
  const active = item.status === 'REQUESTED' || item.status === 'CONFIRMED';
  const inProgress = started && end > now && active;
  const wa = waLink(item.phone);

  return (
    <li className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:gap-4">
      <div className="w-28 shrink-0">
        <p className="font-semibold tabular-nums text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-base, 0.9375rem)' }}>
          {ktmTime(item.startsAt)}
        </p>
        <p className="tabular-nums text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
          to {ktmTime(item.endsAt)}
        </p>
      </div>

      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-[color:var(--admin-fg)]">{item.name}</p>
          <StatusPill tone={TONE[item.status]}>{LABEL[item.status]}</StatusPill>
          {inProgress && <StatusPill tone="accent">Happening now</StatusPill>}
          {active && started && !inProgress && <StatusPill tone="warning">Time has passed</StatusPill>}
          <span className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
            {SOURCE[item.source] || item.source}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
          <a href={`mailto:${item.email}`} className="inline-flex items-center gap-1.5 hover:text-[color:var(--admin-accent)]">
            <Mail className="h-3.5 w-3.5" aria-hidden /> {item.email}
          </a>
          <a href={`tel:${String(item.phone).replace(/\s/g, '')}`} className="inline-flex items-center gap-1.5 hover:text-[color:var(--admin-accent)]">
            <Phone className="h-3.5 w-3.5" aria-hidden /> {item.phone}
          </a>
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[color:var(--admin-success)] hover:underline">
              <MessageCircle className="h-3.5 w-3.5" aria-hidden /> WhatsApp
            </a>
          )}
        </div>
        {item.notes && (
          <p className="whitespace-pre-line rounded-lg bg-[color:var(--admin-bg-muted)] px-3 py-2 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
            {item.notes}
          </p>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:w-52 sm:justify-end">
        {item.status === 'REQUESTED' && (
          <Button size="sm" disabled={busy} onClick={() => onSet(item, 'CONFIRMED', 'Visit confirmed.')}>
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Confirm
          </Button>
        )}
        {item.status === 'CONFIRMED' && started && (
          <>
            <Button size="sm" disabled={busy} onClick={() => onSet(item, 'COMPLETED', 'Marked as completed.')}>
              <CalendarCheck className="h-3.5 w-3.5" aria-hidden /> Completed
            </Button>
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => onSet(item, 'NO_SHOW', 'Marked as no-show.')}>
              <UserX className="h-3.5 w-3.5" aria-hidden /> No-show
            </Button>
          </>
        )}
        {active && !(item.status === 'CONFIRMED' && started) && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => onCancel(item)}>
            <XCircle className="h-3.5 w-3.5" aria-hidden /> {item.status === 'REQUESTED' ? 'Decline' : 'Cancel'}
          </Button>
        )}
        {!active && (
          <Button size="sm" variant="secondary" disabled={busy} onClick={() => onSet(item, 'REQUESTED', 'Reopened as a request.')}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Reopen
          </Button>
        )}
      </div>
    </li>
  );
}

export default function AppointmentsAdminPage() {
  const { data, error, isLoading, isValidating, refresh, mutate } = useAdminData(`${API}?sort=starts_asc`, { refreshInterval: 20_000 });
  const items = useMemo(() => data?.data || [], [data]);
  const [tab, setTab] = useState('upcoming');
  const [q, setQ] = useState('');
  const [source, setSource] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [toCancel, setToCancel] = useState(null);
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setClock(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  const todayKey = ktmDay(new Date(clock).toISOString());

  const groups = useMemo(() => {
    const isActive = (i) => i.status === 'REQUESTED' || i.status === 'CONFIRMED';
    const isFutureOrNow = (i) => new Date(i.endsAt).getTime() > clock;
    return {
      upcoming: items.filter((i) => isActive(i) && isFutureOrNow(i)),
      requested: items.filter((i) => i.status === 'REQUESTED'),
      past: items.filter((i) => i.status === 'COMPLETED' || (isActive(i) && !isFutureOrNow(i))),
      cancelled: items.filter((i) => i.status === 'CANCELLED' || i.status === 'NO_SHOW'),
      all: items,
    };
  }, [items, clock]);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = groups[tab].filter((i) => {
      if (source && i.source !== source) return false;
      if (!needle) return true;
      return `${i.name} ${i.email} ${i.phone} ${i.notes || ''}`.toLowerCase().includes(needle);
    });
    const dir = tab === 'past' || tab === 'cancelled' || tab === 'all' ? -1 : 1;
    return [...list].sort((a, b) => dir * (new Date(a.startsAt) - new Date(b.startsAt)));
  }, [groups, tab, q, source]);

  const byDay = useMemo(() => {
    const map = new Map();
    for (const i of visible) {
      const k = ktmDay(i.startsAt);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(i);
    }
    return [...map.entries()];
  }, [visible]);

  const waiting = groups.requested.length;
  const today = groups.upcoming.filter((i) => ktmDay(i.startsAt) === todayKey).length;

  const replace = (updated) => mutate((cur) => (cur ? { ...cur, data: cur.data.map((i) => (i.id === updated.id ? { ...i, ...updated } : i)) } : cur), { revalidate: false });

  async function setStatus(item, status, message) {
    const previous = item.status;
    setBusyId(item.id);
    try {
      const out = await call('PATCH', `/${item.id}`, { status });
      replace(out.data);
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
                  const back = await call('PATCH', `/${item.id}`, { status: previous });
                  replace(back.data);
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
      setBusyId(null);
    }
  }

  async function confirmCancel() {
    const item = toCancel;
    setToCancel(null);
    await setStatus(item, 'CANCELLED', item.status === 'REQUESTED' ? 'Request declined.' : 'Visit cancelled.');
  }

  const tabs = [
    { value: 'upcoming', label: 'Upcoming', count: groups.upcoming.length },
    { value: 'requested', label: 'Needs confirmation', count: waiting },
    { value: 'past', label: 'Past', count: groups.past.length },
    { value: 'cancelled', label: 'Cancelled', count: groups.cancelled.length },
    { value: 'all', label: 'All', count: groups.all.length },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Appointments"
        description="Office visits booked through the chat, the website or by your team. All times are Nepal time (Kathmandu)."
        actions={
          <Button variant="secondary" onClick={refresh} loading={isValidating && !isLoading}>
            {!(isValidating && !isLoading) && <RefreshCw className="h-4 w-4" aria-hidden />}
            Refresh
          </Button>
        }
      />

      {!isLoading && !error && (waiting > 0 || today > 0) && (
        <div className="mb-4 flex flex-col gap-2 rounded-xl bg-[color:var(--admin-accent-subtle)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between" style={{ fontSize: 'var(--admin-text-sm)' }}>
          <p className="flex items-center gap-2 text-[color:var(--admin-fg)]">
            <CalendarClock className="h-4 w-4 shrink-0 text-[color:var(--admin-accent)]" aria-hidden />
            <span>
              {waiting > 0 && (
                <>
                  <strong>{waiting}</strong> {waiting === 1 ? 'request is' : 'requests are'} waiting for you to confirm.{' '}
                </>
              )}
              {today > 0 && (
                <>
                  <strong>{today}</strong> {today === 1 ? 'visit' : 'visits'} today.
                </>
              )}
            </span>
          </p>
          {waiting > 0 && tab !== 'requested' && (
            <button type="button" className="font-semibold text-[color:var(--admin-accent)] underline" onClick={() => setTab('requested')}>
              Review requests
            </button>
          )}
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SegmentedControl label="Appointment views" options={tabs} value={tab} onChange={setTab} />
        <SearchInput value={q} onChange={setQ} placeholder="Search name, email, phone or notes" className="w-full sm:w-72" aria-label="Search appointments" />
        <FilterSelect value={source} onChange={setSource} label="Booked through">
          <option value="">Any source</option>
          <option value="CHAT">Chat</option>
          <option value="WEB_FORM">Website form</option>
          <option value="ADMIN">Added by staff</option>
        </FilterSelect>
      </div>

      {error && <ErrorState message="Could not load appointments." onRetry={refresh} />}

      {isLoading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : byDay.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title={q || source ? 'No matches' : EMPTY[tab].title}
          description={q || source ? 'Try a different search or clear the source filter.' : EMPTY[tab].description}
          action={
            q || source ? (
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => {
                  setQ('');
                  setSource('');
                }}
              >
                Clear filters
              </button>
            ) : null
          }
        />
      ) : (
        <div className="space-y-5">
          {byDay.map(([key, rows]) => {
            const h = dayHeading(key, todayKey);
            return (
              <section key={key} aria-label={h.main}>
                <h2 className="mb-2 flex items-baseline gap-2 px-1">
                  <span className={`font-semibold ${key === todayKey ? 'text-[color:var(--admin-accent)]' : 'text-[color:var(--admin-fg)]'}`} style={{ fontSize: 'var(--admin-text-base, 0.9375rem)' }}>
                    {h.main}
                  </span>
                  <span className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                    {h.sub} · {rows.length} {rows.length === 1 ? 'visit' : 'visits'}
                  </span>
                </h2>
                <Surface className="p-0">
                  <ul className="divide-y divide-[color:var(--admin-border)]">
                    {rows.map((item) => (
                      <AppointmentRow key={item.id} item={item} now={clock} busy={busyId === item.id} onSet={setStatus} onCancel={setToCancel} />
                    ))}
                  </ul>
                </Surface>
              </section>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toCancel)}
        title={toCancel?.status === 'REQUESTED' ? 'Decline this request?' : 'Cancel this visit?'}
        description={toCancel ? `${toCancel.name} will not be told automatically, so contact them to explain. The time slot becomes free again.` : ''}
        confirmLabel={toCancel?.status === 'REQUESTED' ? 'Decline request' : 'Cancel visit'}
        destructive
        onConfirm={confirmCancel}
        onCancel={() => setToCancel(null)}
      />
    </div>
  );
}
