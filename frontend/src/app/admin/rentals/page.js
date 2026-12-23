'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { ArrowRight, CheckCircle2, Mail, MessageCircle, PackageCheck, PackageOpen, Phone, RefreshCw, RotateCcw, Shirt, XCircle } from 'lucide-react';
import useAdminData from '@/hooks/useAdminData';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  SearchInput,
  SegmentedControl,
  Skeleton,
  StatusPill,
  Surface,
} from '@/components/admin/ui';
import { createApi } from '@/components/admin/inboxParts';

const API = '/api/rentals/admin/requests';
const call = createApi(API);

const KTM_OFFSET_MS = (5 * 60 + 45) * 60 * 1000;
const LABEL = { REQUESTED: 'Needs confirmation', CONFIRMED: 'Ready for pickup', OUT: 'Out with traveller', RETURNED: 'Returned', CANCELLED: 'Cancelled' };
const TONE = { REQUESTED: 'accent', CONFIRMED: 'success', OUT: 'warning', RETURNED: 'neutral', CANCELLED: 'neutral' };
const SOURCE = { CHAT: 'Chat', WEB_FORM: 'Website form', ADMIN: 'Added by staff' };
const ACTIVE = ['REQUESTED', 'CONFIRMED', 'OUT'];

const EMPTY = {
  active: { title: 'No open rentals', description: 'Requests from the website and the chat assistant will appear here.' },
  REQUESTED: { title: 'Nothing to confirm', description: 'Every request has been confirmed or declined.' },
  CONFIRMED: { title: 'Nothing waiting for pickup', description: 'Confirmed rentals are listed here until the gear is handed over.' },
  OUT: { title: 'No gear is out', description: 'Gear you have handed over is listed here until it comes back.' },
  RETURNED: { title: 'No returns yet', description: 'Completed rentals will be listed here.' },
  CANCELLED: { title: 'No cancelled rentals', description: 'Declined and cancelled requests will be listed here.' },
};

const ktmDay = (iso) => new Date(new Date(iso).getTime() + KTM_OFFSET_MS).toISOString().slice(0, 10);
const dayDiff = (a, b) => Math.round((new Date(`${a}T00:00:00Z`) - new Date(`${b}T00:00:00Z`)) / 86400000);
const fmtDay = (iso) => new Date(iso).toLocaleDateString('en-GB', { timeZone: 'Asia/Kathmandu', weekday: 'short', day: 'numeric', month: 'short' });
const money = (n, cur) => `${cur || 'USD'} ${Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

function waLink(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return null;
  return `https://wa.me/${digits.length === 10 ? `977${digits}` : digits}`;
}

/** Short, human note about timing, only for rentals still in progress. */
function timing(row, todayKey) {
  if (row.status === 'REQUESTED' || row.status === 'CONFIRMED') {
    const d = dayDiff(ktmDay(row.pickupAt), todayKey);
    if (d < 0) return { text: `Pickup was ${-d} ${-d === 1 ? 'day' : 'days'} ago`, tone: 'warning' };
    if (d === 0) return { text: 'Pickup today', tone: 'accent' };
    if (d === 1) return { text: 'Pickup tomorrow', tone: 'accent' };
    return { text: `Pickup in ${d} days`, tone: 'neutral' };
  }
  if (row.status === 'OUT') {
    const d = dayDiff(todayKey, ktmDay(row.returnAt));
    if (d > 0) return { text: `Overdue by ${d} ${d === 1 ? 'day' : 'days'}`, tone: 'danger' };
    if (d === 0) return { text: 'Due back today', tone: 'warning' };
    return { text: `Due back in ${-d} ${-d === 1 ? 'day' : 'days'}`, tone: 'neutral' };
  }
  return null;
}

function RentalCard({ row, todayKey, busy, onSet, onCancel }) {
  const t = timing(row, todayKey);
  const days = Math.max(1, dayDiff(ktmDay(row.returnAt), ktmDay(row.pickupAt)));
  const wa = waLink(row.phone);
  return (
    <Surface>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-[color:var(--admin-fg)]">{row.name}</h3>
            <StatusPill tone={TONE[row.status]}>{LABEL[row.status]}</StatusPill>
            {t && <StatusPill tone={t.tone}>{t.text}</StatusPill>}
            <span className="text-[color:var(--admin-fg-muted)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
              {SOURCE[row.source] || row.source}
            </span>
          </div>

          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
            {fmtDay(row.pickupAt)} <ArrowRight className="h-3.5 w-3.5 text-[color:var(--admin-fg-muted)]" aria-hidden /> {fmtDay(row.returnAt)}
            <span className="font-normal text-[color:var(--admin-fg-muted)]">
              · {days} {days === 1 ? 'day' : 'days'}
              {row.estimatedTotal != null ? ` · ${money(row.estimatedTotal, row.currency)}` : ''}
            </span>
          </p>

          <ul className="flex flex-wrap gap-1.5" aria-label="Gear requested">
            {(row.lines || []).map((line) => (
              <li key={line.id} className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--admin-border)] bg-[color:var(--admin-bg-muted)] px-2.5 py-1 text-[color:var(--admin-fg)]" style={{ fontSize: 'var(--admin-text-xs)' }}>
                <Shirt className="h-3 w-3 text-[color:var(--admin-fg-muted)]" aria-hidden />
                {line.gear?.title || 'Item'} × {line.qty}
                {line.size ? <span className="text-[color:var(--admin-fg-muted)]">({line.size})</span> : null}
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
            <a href={`mailto:${row.email}`} className="inline-flex items-center gap-1.5 hover:text-[color:var(--admin-accent)]">
              <Mail className="h-3.5 w-3.5" aria-hidden /> {row.email}
            </a>
            <a href={`tel:${String(row.phone).replace(/\s/g, '')}`} className="inline-flex items-center gap-1.5 hover:text-[color:var(--admin-accent)]">
              <Phone className="h-3.5 w-3.5" aria-hidden /> {row.phone}
            </a>
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[color:var(--admin-success)] hover:underline">
                <MessageCircle className="h-3.5 w-3.5" aria-hidden /> WhatsApp
              </a>
            )}
          </div>

          {row.notes && (
            <p className="whitespace-pre-line rounded-lg bg-[color:var(--admin-bg-muted)] px-3 py-2 text-[color:var(--admin-fg-secondary)]" style={{ fontSize: 'var(--admin-text-sm)' }}>
              {row.notes}
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 lg:w-52 lg:justify-end">
          {row.status === 'REQUESTED' && (
            <Button size="sm" disabled={busy} onClick={() => onSet(row, 'CONFIRMED', 'Rental confirmed.')}>
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Confirm
            </Button>
          )}
          {row.status === 'CONFIRMED' && (
            <Button size="sm" disabled={busy} onClick={() => onSet(row, 'OUT', 'Marked as handed over.')}>
              <PackageOpen className="h-3.5 w-3.5" aria-hidden /> Hand over
            </Button>
          )}
          {row.status === 'OUT' && (
            <Button size="sm" disabled={busy} onClick={() => onSet(row, 'RETURNED', 'Gear marked as returned.')}>
              <PackageCheck className="h-3.5 w-3.5" aria-hidden /> Mark returned
            </Button>
          )}
          {(row.status === 'REQUESTED' || row.status === 'CONFIRMED') && (
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => onCancel(row)}>
              <XCircle className="h-3.5 w-3.5" aria-hidden /> {row.status === 'REQUESTED' ? 'Decline' : 'Cancel'}
            </Button>
          )}
          {(row.status === 'CANCELLED' || row.status === 'RETURNED') && (
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => onSet(row, row.status === 'RETURNED' ? 'OUT' : 'REQUESTED', row.status === 'RETURNED' ? 'Moved back to out with traveller.' : 'Reopened as a request.')}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden /> {row.status === 'RETURNED' ? 'Not returned yet' : 'Reopen'}
            </Button>
          )}
        </div>
      </div>
    </Surface>
  );
}

export default function AdminRentalsPage() {
  const { data, error, isLoading, isValidating, refresh, mutate } = useAdminData(API, { refreshInterval: 30_000 });
  const rows = useMemo(() => data?.data || data?.items || [], [data]);
  const [tab, setTab] = useState('active');
  const [q, setQ] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [toCancel, setToCancel] = useState(null);
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setClock(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  const todayKey = ktmDay(new Date(clock).toISOString());

  const counts = useMemo(() => {
    const c = { active: 0 };
    for (const r of rows) {
      c[r.status] = (c[r.status] || 0) + 1;
      if (ACTIVE.includes(r.status)) c.active += 1;
    }
    return c;
  }, [rows]);
  const overdue = useMemo(() => rows.filter((r) => r.status === 'OUT' && dayDiff(todayKey, ktmDay(r.returnAt)) > 0).length, [rows, todayKey]);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (tab === 'active' ? !ACTIVE.includes(r.status) : r.status !== tab) return false;
      if (!needle) return true;
      const gear = (r.lines || []).map((l) => l.gear?.title || '').join(' ');
      return `${r.name} ${r.email} ${r.phone} ${r.notes || ''} ${gear}`.toLowerCase().includes(needle);
    });
    const dir = tab === 'RETURNED' || tab === 'CANCELLED' ? -1 : 1;
    return [...list].sort((a, b) => dir * (new Date(a.pickupAt) - new Date(b.pickupAt)));
  }, [rows, tab, q]);

  const replace = (updated) => mutate((cur) => (cur ? { ...cur, data: (cur.data || cur.items).map((r) => (r.id === updated.id ? { ...r, ...updated, lines: r.lines } : r)) } : cur), { revalidate: false });

  async function setStatus(row, status, message) {
    const previous = row.status;
    setBusyId(row.id);
    try {
      const out = await call('PATCH', `/${row.id}`, { status });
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
                  const back = await call('PATCH', `/${row.id}`, { status: previous });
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
    const row = toCancel;
    setToCancel(null);
    await setStatus(row, 'CANCELLED', row.status === 'REQUESTED' ? 'Request declined.' : 'Rental cancelled. Stock is free again.');
  }

  const tabs = [
    { value: 'active', label: 'Active', count: counts.active },
    { value: 'REQUESTED', label: 'Needs confirmation', count: counts.REQUESTED || 0 },
    { value: 'CONFIRMED', label: 'Ready for pickup', count: counts.CONFIRMED || 0 },
    { value: 'OUT', label: 'Out', count: counts.OUT || 0 },
    { value: 'RETURNED', label: 'Returned', count: counts.RETURNED || 0 },
    { value: 'CANCELLED', label: 'Cancelled', count: counts.CANCELLED || 0 },
  ];
  const waiting = counts.REQUESTED || 0;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Rental requests"
        description="Confirm requests, hand gear over and record returns. Every open request holds its gear for the chosen dates until you decline it or it is returned."
        actions={
          <>
            <Button variant="secondary" onClick={refresh} loading={isValidating && !isLoading}>
              {!(isValidating && !isLoading) && <RefreshCw className="h-4 w-4" aria-hidden />}
              Refresh
            </Button>
            <Link href="/admin/gear" className="admin-btn admin-btn-secondary">
              <Shirt className="h-4 w-4" aria-hidden /> Gear catalog
            </Link>
          </>
        }
      />

      {!isLoading && !error && (waiting > 0 || overdue > 0) && (
        <div className="mb-4 flex flex-col gap-2 rounded-xl bg-[color:var(--admin-accent-subtle)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between" style={{ fontSize: 'var(--admin-text-sm)' }}>
          <p className="text-[color:var(--admin-fg)]">
            {waiting > 0 && (
              <>
                <strong>{waiting}</strong> {waiting === 1 ? 'request needs' : 'requests need'} confirming.{' '}
              </>
            )}
            {overdue > 0 && (
              <span className="text-[color:var(--admin-danger)]">
                <strong>{overdue}</strong> {overdue === 1 ? 'rental is' : 'rentals are'} overdue for return.
              </span>
            )}
          </p>
          <div className="flex gap-3">
            {waiting > 0 && tab !== 'REQUESTED' && (
              <button type="button" className="font-semibold text-[color:var(--admin-accent)] underline" onClick={() => setTab('REQUESTED')}>
                Review requests
              </button>
            )}
            {overdue > 0 && tab !== 'OUT' && (
              <button type="button" className="font-semibold text-[color:var(--admin-accent)] underline" onClick={() => setTab('OUT')}>
                See what is out
              </button>
            )}
          </div>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SegmentedControl label="Rental stages" options={tabs} value={tab} onChange={setTab} />
        <SearchInput value={q} onChange={setQ} placeholder="Search name, email, phone or gear" className="w-full sm:w-72" aria-label="Search rentals" />
      </div>

      {error && <ErrorState message="Could not load rental requests." onRetry={refresh} />}

      {isLoading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Shirt}
          title={q ? 'No matches' : EMPTY[tab].title}
          description={q ? 'Try a different name, email or gear item.' : EMPTY[tab].description}
          action={
            q ? (
              <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setQ('')}>
                Clear search
              </button>
            ) : null
          }
        />
      ) : (
        <ul className="space-y-3">
          {visible.map((row) => (
            <li key={row.id}>
              <RentalCard row={row} todayKey={todayKey} busy={busyId === row.id} onSet={setStatus} onCancel={setToCancel} />
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(toCancel)}
        title={toCancel?.status === 'REQUESTED' ? 'Decline this request?' : 'Cancel this rental?'}
        description={toCancel ? `${toCancel.name} will not be told automatically, so contact them to explain. The reserved gear becomes available to others again.` : ''}
        confirmLabel={toCancel?.status === 'REQUESTED' ? 'Decline request' : 'Cancel rental'}
        destructive
        onConfirm={confirmCancel}
        onCancel={() => setToCancel(null)}
      />
    </div>
  );
}
