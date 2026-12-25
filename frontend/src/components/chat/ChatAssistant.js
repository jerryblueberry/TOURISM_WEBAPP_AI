'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  X,
  Send,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  Sparkles,
  CalendarClock,
} from 'lucide-react';
import LOGO from '@/app/assets/brand/logo.webp';
import ChatLauncher from './ChatLauncher';

const API = (process.env.NEXT_PUBLIC_API_URL || '/api').replace(/\/$/, '');
const SESSION_KEY = 'yh_chat_session';
const APPOINTMENT_PROMPT = 'I would like to book an office appointment';
const MANAGE_APPOINTMENT_PROMPT = 'I need to cancel or reschedule my appointment';
const RENTAL_PROMPT = 'I would like to rent trek gear';

const SKIP_PAGE = new Set([
  'admin',
  'api',
  'blog',
  'styles',
  'travel-info',
  'tours',
  'contact',
  'about',
  'gallery',
  'treks',
  'resources',
  'legal',
  'activities',
]);

function pageFromPath(pathname) {
  const clean = String(pathname || '').split('?')[0].replace(/\/+$/, '') || '/';
  const parts = clean.split('/').filter(Boolean);
  if (!parts.length) return { kind: 'home', path: '/', trekSlug: null };
  if (parts[0] === 'tours' && parts[1]) return { kind: 'tour', path: `/tours/${parts[1]}`, trekSlug: null };
  if (parts.length === 3 && !SKIP_PAGE.has(parts[0])) {
    return { kind: 'trek', path: clean, trekSlug: parts[2] };
  }
  if (parts.length === 2 && !SKIP_PAGE.has(parts[0])) return { kind: 'region', path: clean, trekSlug: null };
  if (parts.length === 1 && !SKIP_PAGE.has(parts[0])) return { kind: 'country', path: clean, trekSlug: null };
  return { kind: 'page', path: clean, trekSlug: null };
}

function startersFor(page) {
  if (page.kind === 'trek') {
    return ['How difficult is this trek?', 'What is the best season for this trek?', 'How many days is this trek?'];
  }
  if (page.kind === 'tour') {
    return ['How long is this tour?', 'What is included in this tour?', 'What is the best time for this tour?'];
  }
  if (page.kind === 'region') {
    return ['Which treks are in this region?', 'What is the best season here?', 'How do I reach this region?'];
  }
  if (page.kind === 'country') {
    return ['Which treks do you offer here?', 'What is the best season to visit?', 'Where is your office?'];
  }
  return ['Where is your office?', 'Which trek is best for beginners?', 'How difficult is Everest Classic?'];
}

const KTM_OFFSET_MS = (5 * 60 + 45) * 60 * 1000;
const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function isValidEmailClient(email) {
  const trimmed = String(email || '').trim();
  if (!trimmed || trimmed.length > 254 || trimmed.includes('..')) return false;
  return /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)*\.[A-Za-z]{2,}$/.test(trimmed);
}

function normalizeNepalPhoneClient(phone) {
  let cleaned = String(phone || '').replace(/[^\d+]/g, '');
  if (cleaned.startsWith('00977')) cleaned = `+977${cleaned.slice(5)}`;
  else if (/^977(?:9[6-8]\d{8}|[1-9]\d{7})$/.test(cleaned)) cleaned = `+${cleaned}`;
  if (/^09[6-8]\d{8}$/.test(cleaned)) cleaned = cleaned.slice(1);
  if (/^\+97709[6-8]\d{8}$/.test(cleaned)) cleaned = `+977${cleaned.slice(5)}`;
  return cleaned;
}

function isValidNepalPhoneClient(phone) {
  const n = normalizeNepalPhoneClient(phone);
  return /^(?:\+977)?9[6-8]\d{8}$/.test(n) || /^(?:\+977[1-9]\d{7}|0[1-9]\d{7})$/.test(n);
}

function getKtmDateStr(offsetDays = 0) {
  const d = new Date(Date.now() + KTM_OFFSET_MS + offsetDays * 86400000);
  return d.toISOString().slice(0, 10);
}

function formatSlotClient(slot) {
  if (slot.dateStr && slot.time12 && slot.dateLabel) return slot;
  const d = new Date(slot.startsAt);
  const shifted = new Date(d.getTime() + KTM_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const mo = shifted.getUTCMonth();
  const day = shifted.getUTCDate();
  const hh = shifted.getUTCHours();
  const mm = shifted.getUTCMinutes();
  const dateStr = `${y}-${String(mo + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const time24 = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const period = hh >= 12 ? 'PM' : 'AM';
  const time12 = `${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${period}`;
  const dateLabel = `${WEEKDAYS_SHORT[shifted.getUTCDay()]}, ${MONTHS_SHORT[mo]} ${day}`;
  return { ...slot, dateStr, time24, time12, dateLabel };
}

function stripRawSlotLines(text) {
  const lines = String(text || '').split('\n');
  const kept = lines.filter((l) => !/^\s*\d+\.\s+\*\*/.test(l) && !/Click a slot below/i.test(l));
  return kept.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function SlotPickerCard({ slots, interactive, busy, onSelect }) {
  const todayStr = getKtmDateStr(0);
  const tomorrowStr = getKtmDateStr(1);

  const groups = [];
  const byDate = new Map();
  slots.forEach((rawSlot, idx) => {
    const s = formatSlotClient(rawSlot);
    const enriched = { ...s, index: rawSlot.index || idx + 1 };
    if (!byDate.has(s.dateStr)) {
      const prefix = s.dateStr === todayStr ? 'Today · ' : s.dateStr === tomorrowStr ? 'Tomorrow · ' : '';
      const group = { dateStr: s.dateStr, heading: `${prefix}${s.dateLabel}`, items: [] };
      byDate.set(s.dateStr, group);
      groups.push(group);
    }
    byDate.get(s.dateStr).items.push(enriched);
  });

  return (
    <div className="mt-2 rounded-2xl border border-[color:var(--yh-mist-deep,#c5d3e0)] bg-[color:var(--yh-snow,#F4F7FA)] p-3">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[color:var(--yh-copper,#B85C38)]">
          <CalendarClock className="h-3.5 w-3.5" />
          Open Slots · Kathmandu (NPT)
        </span>
        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-[color:var(--yh-ink-muted,#3d4f66)] ring-1 ring-[color:var(--yh-mist-deep,#c5d3e0)]">
          Click or type
        </span>
      </div>

      <div className="space-y-2.5">
        {groups.map((g) => (
          <div key={g.dateStr}>
            <p className="mb-1.5 text-[11px] font-semibold text-[color:var(--yh-ink,#0B1220)]">{g.heading}</p>
            <div className="grid grid-cols-2 gap-1.5">
              {g.items.map((slot) => (
                <button
                  key={slot.startsAt || slot.label}
                  type="button"
                  disabled={!interactive || busy}
                  onClick={() => onSelect(slot.label)}
                  className="group flex items-center justify-between rounded-xl border border-[color:var(--yh-mist-deep,#c5d3e0)] bg-white px-2.5 py-2 text-left transition hover:border-[color:var(--yh-copper,#B85C38)] hover:bg-[color:var(--yh-copper,#B85C38)]/5 disabled:cursor-default disabled:opacity-60"
                >
                  <span className="flex items-center gap-1.5">
                    <span className="inline-flex h-4 min-w-[18px] items-center justify-center rounded-md bg-[color:var(--yh-snow,#F4F7FA)] px-1 text-[10px] font-semibold text-[color:var(--yh-ink-muted,#3d4f66)] group-hover:bg-[color:var(--yh-copper,#B85C38)]/15 group-hover:text-[color:var(--yh-copper,#B85C38)]">
                      {slot.index}
                    </span>
                    <span className="text-[12.5px] font-semibold text-[color:var(--yh-ink,#0B1220)]">
                      {slot.time12}
                    </span>
                  </span>
                  <span className="text-[10px] text-[color:var(--yh-ink-muted,#3d4f66)]">{slot.time24}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-2.5 text-[11px] leading-snug text-[color:var(--yh-ink-muted,#3d4f66)]">
        Tap any time above, or type a slot # (e.g. <strong>1</strong>) or time (e.g. <strong>3:30 PM</strong>).
      </p>
    </div>
  );
}

/** Light markdown → React nodes (paragraphs, bullets, bold). */
function MessageBody({ text }) {
  if (!text) return null;
  const blocks = String(text).trim().split(/\n{2,}/);

  return (
    <div className="space-y-2.5 text-[13.5px] leading-relaxed tracking-[0.01em]">
      {blocks.map((block, bi) => {
        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        const isList = lines.every((l) => /^[-*•]\s+/.test(l) || /^\d+\.\s+/.test(l));
        if (isList) {
          return (
            <ul key={bi} className="space-y-1.5 pl-0.5">
              {lines.map((line, li) => (
                <li key={li} className="flex gap-2">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[color:var(--yh-copper,#B85C38)]" />
                  <span>{formatInline(line.replace(/^[-*•]\s+/, '').replace(/^\d+\.\s+/, ''))}</span>
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={bi} className="text-[color:var(--yh-ink,#0B1220)]">
            {lines.map((line, li) => (
              <span key={li}>
                {li > 0 && <br />}
                {formatInline(line)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

function formatInline(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-[color:var(--yh-slate,#0B1220)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-1 py-1" aria-label="Assistant is typing">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-1.5 w-1.5 animate-pulse rounded-full bg-[color:var(--yh-ink-muted,#3d4f66)]"
          style={{ animationDelay: `${i * 150}ms` }}
        />
      ))}
    </div>
  );
}

/** Mounted by ChatWidget on the first click, so it starts open. */
export default function ChatAssistant() {
  const pathname = usePathname();
  const page = useMemo(() => pageFromPath(pathname), [pathname]);
  const trekSlug = page.trekSlug;
  const starters = useMemo(() => startersFor(page), [page]);
  const [open, setOpen] = useState(true);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [messages, setMessages] = useState([]);
  const [followUps, setFollowUps] = useState([]);
  const [bookingActive, setBookingActive] = useState(false);
  const [validationError, setValidationError] = useState('');
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const lastAssistantIdx = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'assistant') return i;
    }
    return -1;
  }, [messages]);

  const latestAgent = lastAssistantIdx >= 0 ? messages[lastAssistantIdx]?.agent : null;
  const expectingField = latestAgent?.expecting || latestAgent?.missing?.[0] || null;
  const suppressFollowUps = Boolean(
    latestAgent?.slots?.length ||
      (latestAgent?.candidates?.length && latestAgent?.stage === 'manage_pick') ||
      latestAgent?.needsConfirmation ||
      latestAgent?.stage === 'manage_action'
  );

  useEffect(() => {
    const existing = localStorage.getItem(SESSION_KEY);
    if (existing) setSessionId(existing);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open, busy]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 120);
  }, [open]);

  if (pathname?.startsWith('/admin')) return null;

  async function send(text, { fromUserInput = false } = {}) {
    const message = (text || input).trim();
    if (!message || busy) return;

    if (fromUserInput) {
      const isControlOrQuestion =
        /\?$/.test(message) ||
        /^(cancel|reschedule|restart|reset|help|book|stop|back|hi|hello|namaste)\b/i.test(message);

      if (!isControlOrQuestion && (expectingField === 'email' || expectingField === 'manage_email')) {
        if (!isValidEmailClient(message)) {
          setValidationError('Please enter a valid email address (e.g. name@example.com).');
          inputRef.current?.focus();
          return;
        }
      }

      if (!isControlOrQuestion && expectingField === 'phone') {
        if (!isValidNepalPhoneClient(message)) {
          setValidationError(
            'Enter a valid Nepali phone number, such as 09851134724, 9851134724, or +977 9851134724, or a landline like 01-4123456.'
          );
          inputRef.current?.focus();
          return;
        }
      }
    }

    setInput('');
    setError('');
    setValidationError('');
    setFollowUps([]);
    setBusy(true);
    setMessages((m) => [...m, { role: 'user', content: message }]);

    try {
      const jsonRes = await fetch(`${API}/chatbot/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          trekSlug: trekSlug || undefined,
          pagePath: page.path || undefined,
          sessionId: sessionId || undefined,
        }),
      });
      const data = await jsonRes.json();
      if (jsonRes.status === 429) {
        setError('A moment please — too many requests. Try again shortly.');
        return;
      }
      if (!jsonRes.ok) throw new Error(data.message || 'Chat unavailable');
      if (data.sessionId) {
        setSessionId(data.sessionId);
        localStorage.setItem(SESSION_KEY, data.sessionId);
      }
      const agent = data.agent || null;
      if (agent?.intent === 'appointment') {
        setBookingActive(!['booked', 'cancelled', 'rescheduled'].includes(agent.stage));
      } else if (agent?.intent === 'rental') {
        setBookingActive(agent.stage !== 'requested');
      } else if (agent) {
        setBookingActive(false);
      }
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content: data.answer,
          sources: data.sources || [],
          agent,
        },
      ]);
      setFollowUps(data.suggestedFollowUps || []);
    } catch (err) {
      setError(err.message || 'Unable to reach the assistant right now.');
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content:
            "I'm having trouble reaching our guides just now. Please try again in a moment, or email us from the contact section on the site.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function startAppointment() {
    if (busy) return;
    setBookingActive(true);
    send(APPOINTMENT_PROMPT);
  }

  function startManageAppointment() {
    if (busy) return;
    setBookingActive(true);
    send(MANAGE_APPOINTMENT_PROMPT);
  }

  function startRental() {
    if (busy) return;
    setBookingActive(true);
    send(RENTAL_PROMPT);
  }

  async function feedback(rating) {
    if (!sessionId) return;
    await fetch(`${API}/chatbot/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, rating }),
    }).catch(() => {});
  }

  function resetChat() {
    localStorage.removeItem(SESSION_KEY);
    setSessionId('');
    setMessages([]);
    setFollowUps([]);
    setError('');
    setValidationError('');
    setBookingActive(false);
  }

  return (
    <div className="yh-chat-anchor fixed bottom-4 right-4 z-[60] flex flex-col items-end" style={{ fontFamily: 'var(--yh-font-ui)' }}>
      {open && (
        <div
          className="mb-3 flex h-[min(62vh,520px)] w-[min(100vw-1.5rem,400px)] flex-col overflow-hidden rounded-[18px] border border-[color:var(--yh-mist-deep,#c5d3e0)] bg-[color:var(--yh-snow,#F4F7FA)] shadow-[0_20px_50px_-24px_rgba(11,18,32,0.45)]"
          role="dialog"
          aria-label="Yatra Himalaya trek assistant"
        >
          {/* Header */}
          <div className="relative overflow-hidden bg-[color:var(--yh-slate,#0B1220)] px-4 py-3 text-white">
            <div
              className="pointer-events-none absolute inset-0 opacity-40"
              style={{
                background:
                  'radial-gradient(600px 120px at 10% -20%, rgb(var(--brand-cta-rgb, 184 92 56) / 0.35), transparent), linear-gradient(135deg, rgb(var(--brand-slate-rgb, 11 18 32)) 0%, rgb(var(--brand-slate-mid-rgb, 21 32 51)) 100%)',
              }}
            />
            <div className="relative flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-white ring-1 ring-white/30">
                  <Image src={LOGO} alt="Yatra Himalaya" width={40} height={40} className="h-full w-full object-contain p-0.5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold tracking-tight">Yatra Himalaya</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/70">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Trek and tour assistant
                  </p>
                </div>
              </div>
              <div className="flex gap-0.5">
                <button
                  type="button"
                  className="rounded-lg p-2 text-white/70 transition hover:bg-white/10 hover:text-white"
                  onClick={resetChat}
                  aria-label="New chat"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  className="rounded-lg p-2 text-white/70 transition hover:bg-white/10 hover:text-white"
                  onClick={() => setOpen(false)}
                  aria-label="Close chat"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3.5 overflow-y-auto px-3.5 py-4" aria-live="polite">
            {!messages.length && (
              <div className="space-y-3">
                <div className="space-y-3 rounded-2xl border border-[color:var(--yh-mist-deep,#c5d3e0)] bg-white/80 p-3.5 shadow-sm">
                  <div className="flex items-center gap-2 text-[color:var(--yh-copper,#B85C38)]">
                    <Sparkles className="h-4 w-4" />
                    <p className="text-xs font-semibold uppercase tracking-[0.08em]">Namaste</p>
                  </div>
                  <p className="text-[13.5px] leading-relaxed text-[color:var(--yh-ink-muted,#3d4f66)]">
                    Ask about this page, seasons, difficulty, itineraries, or how to reach our Kathmandu office.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {starters.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => send(s)}
                        className="rounded-full border border-[color:var(--yh-mist-deep,#c5d3e0)] bg-[color:var(--yh-snow,#F4F7FA)] px-2.5 py-1 text-[11px] font-medium text-[color:var(--yh-ink,#0B1220)] transition hover:border-[color:var(--yh-copper,#B85C38)] hover:text-[color:var(--yh-copper,#B85C38)]"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-[color:var(--yh-mist-deep,#c5d3e0)] bg-white p-3 shadow-sm">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color:var(--yh-copper,#B85C38)]/10 text-[color:var(--yh-copper,#B85C38)]">
                      <CalendarClock className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[color:var(--yh-ink,#0B1220)]">Office appointment</p>
                      <p className="text-[11.5px] text-[color:var(--yh-ink-muted,#3d4f66)]">Kathmandu office, a free time slot</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={startAppointment}
                    className="mt-2.5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[color:var(--yh-copper,#B85C38)] px-3 text-[12.5px] font-semibold text-white transition hover:brightness-105 disabled:opacity-50"
                  >
                    Book a visit
                  </button>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={startManageAppointment}
                      className="inline-flex h-8 items-center justify-center rounded-lg border border-[color:var(--yh-mist-deep,#c5d3e0)] bg-[color:var(--yh-snow,#F4F7FA)] px-2 text-[11.5px] font-medium text-[color:var(--yh-ink,#0B1220)] transition hover:border-[color:var(--yh-copper,#B85C38)] hover:text-[color:var(--yh-copper,#B85C38)] disabled:opacity-50"
                    >
                      Change a visit
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={startRental}
                      className="inline-flex h-8 items-center justify-center rounded-lg border border-[color:var(--yh-mist-deep,#c5d3e0)] bg-[color:var(--yh-snow,#F4F7FA)] px-2 text-[11.5px] font-medium text-[color:var(--yh-ink,#0B1220)] transition hover:border-[color:var(--yh-copper,#B85C38)] hover:text-[color:var(--yh-copper,#B85C38)] disabled:opacity-50"
                    >
                      Rent trek gear
                    </button>
                  </div>
                </div>
              </div>
            )}

            {messages.length > 0 && !bookingActive && !busy && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={startAppointment}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--yh-copper,#B85C38)]/35 bg-white px-2.5 py-1 text-[11.5px] font-semibold text-[color:var(--yh-ink,#0B1220)] transition hover:border-[color:var(--yh-copper,#B85C38)] hover:text-[color:var(--yh-copper,#B85C38)]"
                >
                  <CalendarClock className="h-3.5 w-3.5 text-[color:var(--yh-copper,#B85C38)]" />
                  Book a visit
                </button>
                <button
                  type="button"
                  onClick={startManageAppointment}
                  className="rounded-full border border-[color:var(--yh-mist-deep,#c5d3e0)] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[color:var(--yh-ink-muted,#3d4f66)] transition hover:border-[color:var(--yh-copper,#B85C38)] hover:text-[color:var(--yh-copper,#B85C38)]"
                >
                  Change a visit
                </button>
                <button
                  type="button"
                  onClick={startRental}
                  className="rounded-full border border-[color:var(--yh-mist-deep,#c5d3e0)] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[color:var(--yh-ink-muted,#3d4f66)] transition hover:border-[color:var(--yh-copper,#B85C38)] hover:text-[color:var(--yh-copper,#B85C38)]"
                >
                  Rent trek gear
                </button>
              </div>
            )}

            {messages.map((m, i) => {
              const isLatestAssistant = i === lastAssistantIdx;
              const hasSlots = m.role === 'assistant' && m.agent?.slots?.length > 0;
              const hasCandidates =
                m.role === 'assistant' &&
                m.agent?.candidates?.length > 0 &&
                m.agent?.stage === 'manage_pick';
              const displayText = hasSlots ? stripRawSlotLines(m.content) : m.content;

              return (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[92%] ${m.role === 'user' ? '' : 'space-y-1.5'}`}>
                    <div
                      className={
                        m.role === 'user'
                          ? 'rounded-2xl rounded-br-md bg-[color:var(--yh-copper,#B85C38)] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-white shadow-sm'
                          : 'rounded-2xl rounded-bl-md border border-[color:var(--yh-mist-deep,#c5d3e0)] bg-white px-3.5 py-3 text-[color:var(--yh-ink,#0B1220)] shadow-sm'
                      }
                    >
                      {m.role === 'user' ? m.content : <MessageBody text={displayText} />}

                      {hasSlots && (
                        <SlotPickerCard
                          slots={m.agent.slots}
                          interactive={isLatestAssistant}
                          busy={busy}
                          onSelect={(label) => send(label)}
                        />
                      )}

                      {hasCandidates && (
                        <div className="mt-2.5 space-y-1.5">
                          {m.agent.candidates.map((c, idx) => {
                            const parts = formatSlotClient(c);
                            return (
                              <button
                                key={c.id || idx}
                                type="button"
                                disabled={!isLatestAssistant || busy}
                                onClick={() => send(String(idx + 1))}
                                className="flex w-full items-center justify-between rounded-xl border border-[color:var(--yh-mist-deep,#c5d3e0)] bg-[color:var(--yh-snow,#F4F7FA)] px-3 py-2 text-left text-[12px] transition hover:border-[color:var(--yh-copper,#B85C38)] disabled:opacity-60"
                              >
                                <span className="font-semibold text-[color:var(--yh-ink,#0B1220)]">
                                  #{idx + 1} · {parts.dateLabel} · {parts.time12}
                                </span>
                                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] uppercase text-[color:var(--yh-ink-muted,#3d4f66)] ring-1 ring-[color:var(--yh-mist-deep,#c5d3e0)]">
                                  {String(c.status || '').toLowerCase()}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {m.role === 'assistant' && isLatestAssistant && m.agent?.stage === 'manage_action' && (
                        <div className="mt-2.5 flex gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => send('Reschedule')}
                            className="flex-1 rounded-xl bg-[color:var(--yh-copper,#B85C38)] px-3 py-2 text-[12px] font-semibold text-white transition hover:brightness-105 disabled:opacity-50"
                          >
                            Reschedule
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => send('Cancel')}
                            className="flex-1 rounded-xl border border-[color:var(--yh-mist-deep,#c5d3e0)] bg-white px-3 py-2 text-[12px] font-semibold text-[color:var(--yh-ink,#0B1220)] transition hover:border-red-400 hover:text-red-700 disabled:opacity-50"
                          >
                            Cancel visit
                          </button>
                        </div>
                      )}

                      {m.role === 'assistant' && isLatestAssistant && m.agent?.needsConfirmation && (
                        <div className="mt-2.5 flex gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => send('yes')}
                            className="flex-1 rounded-xl bg-[color:var(--yh-copper,#B85C38)] px-3 py-2 text-[12px] font-semibold text-white transition hover:brightness-105 disabled:opacity-50"
                          >
                            {m.agent.intent === 'rental'
                              ? 'Yes, send request'
                              : m.agent.stage === 'confirm_cancel'
                                ? 'Yes, cancel'
                                : m.agent.stage === 'confirm_reschedule'
                                  ? 'Yes, move it'
                                  : 'Yes, confirm'}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              send(
                                m.agent.intent === 'rental'
                                  ? 'Change items'
                                  : m.agent.stage === 'confirm_cancel'
                                    ? 'Reschedule instead'
                                    : 'Show other times'
                              )
                            }
                            className="flex-1 rounded-xl border border-[color:var(--yh-mist-deep,#c5d3e0)] bg-white px-3 py-2 text-[12px] font-medium text-[color:var(--yh-ink,#0B1220)] transition hover:border-[color:var(--yh-copper,#B85C38)] disabled:opacity-50"
                          >
                            {m.agent.intent === 'rental'
                              ? 'Change items'
                              : m.agent.stage === 'confirm_cancel'
                                ? 'Reschedule instead'
                                : 'Other times'}
                          </button>
                        </div>
                      )}
                    </div>
                    {m.role === 'assistant' && m.sources?.length > 0 && (
                      <div className="flex flex-wrap gap-1 px-0.5">
                        {m.sources
                          .filter((s) => s.href)
                          .slice(0, 4)
                          .map((s, j) => (
                            <Link
                              key={j}
                              href={s.href}
                              className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-[color:var(--yh-ink-muted,#3d4f66)] ring-1 ring-[color:var(--yh-mist-deep,#c5d3e0)] transition hover:text-[color:var(--yh-copper,#B85C38)] hover:ring-[color:var(--yh-copper,#B85C38)]"
                            >
                              {s.title || s.slug}
                            </Link>
                          ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {busy && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-md border border-[color:var(--yh-mist-deep,#c5d3e0)] bg-white px-3.5 py-3 shadow-sm">
                  <TypingDots />
                </div>
              </div>
            )}

            {followUps?.length > 0 && !busy && !suppressFollowUps && (
              <div className="space-y-1.5 pt-1">
                <p className="px-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--yh-ink-muted,#3d4f66)]">
                  You might also ask
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {followUps.map((f) => (
                    <button
                      key={f}
                      type="button"
                      className="rounded-full border border-[color:var(--yh-mist-deep,#c5d3e0)] bg-white px-2.5 py-1 text-[11px] text-[color:var(--yh-ink,#0B1220)] transition hover:border-[color:var(--yh-copper,#B85C38)]"
                      onClick={() => send(f)}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800 ring-1 ring-red-100">{error}</p>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Composer */}
          <div className="border-t border-[color:var(--yh-mist-deep,#c5d3e0)] bg-white px-2.5 py-2.5">
            <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  className="rounded-lg p-1.5 text-[color:var(--yh-ink-muted,#3d4f66)] transition hover:bg-[color:var(--yh-snow,#F4F7FA)] hover:text-[color:var(--yh-copper,#B85C38)]"
                  onClick={() => feedback(1)}
                  aria-label="Helpful"
                  title="Helpful"
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  className="rounded-lg p-1.5 text-[color:var(--yh-ink-muted,#3d4f66)] transition hover:bg-[color:var(--yh-snow,#F4F7FA)]"
                  onClick={() => feedback(-1)}
                  aria-label="Not helpful"
                  title="Not helpful"
                >
                  <ThumbsDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={startAppointment}
                  className={`ml-1 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold transition disabled:opacity-50 ${
                    bookingActive
                      ? 'bg-[color:var(--yh-copper,#B85C38)]/15 text-[color:var(--yh-copper,#B85C38)]'
                      : 'bg-[color:var(--yh-snow,#F4F7FA)] text-[color:var(--yh-ink-muted,#3d4f66)] ring-1 ring-[color:var(--yh-mist-deep,#c5d3e0)] hover:text-[color:var(--yh-copper,#B85C38)] hover:ring-[color:var(--yh-copper,#B85C38)]'
                  }`}
                  title="Book office appointment"
                >
                  <CalendarClock className="h-3 w-3" />
                  Appointment
                </button>
              </div>
              <p className="text-[10px] text-[color:var(--yh-ink-muted,#3d4f66)]">
                {bookingActive ? 'Booking' : 'Ask or book'}
              </p>
            </div>
            {validationError && (
              <p className="mb-1.5 rounded-xl bg-amber-50 px-2.5 py-1.5 text-[11.5px] font-medium text-amber-900 ring-1 ring-amber-200">
                {validationError}
              </p>
            )}
            {!validationError &&
              (expectingField === 'email' ||
                expectingField === 'manage_email' ||
                expectingField === 'phone' ||
                expectingField === 'slot') && (
                <p className="mb-1.5 px-1 text-[10.5px] text-[color:var(--yh-ink-muted,#3d4f66)]">
                  {expectingField === 'phone'
                    ? 'Nepali phone: 09851134724, 9851134724, +977 9851134724, or 01-4123456'
                    : expectingField === 'slot'
                      ? 'Click a slot above, or type 1, 3:00 PM, or 2026-12-16 15:00'
                      : 'Email format: name@example.com'}
                </p>
              )}
            <div className="flex items-end gap-2">
              <input
                ref={inputRef}
                type={expectingField === 'email' || expectingField === 'manage_email' ? 'email' : expectingField === 'phone' ? 'tel' : 'text'}
                className={`min-w-0 flex-1 rounded-2xl border bg-[color:var(--yh-snow,#F4F7FA)] px-3.5 py-2.5 text-[13.5px] text-[color:var(--yh-ink,#0B1220)] outline-none transition placeholder:text-[color:var(--yh-ink-muted,#3d4f66)] focus:bg-white ${
                  validationError
                    ? 'border-amber-500 focus:border-amber-600'
                    : 'border-[color:var(--yh-mist-deep,#c5d3e0)] focus:border-[color:var(--yh-copper,#B85C38)]'
                }`}
                placeholder={
                  expectingField === 'email' || expectingField === 'manage_email'
                    ? 'Enter your email (e.g. name@example.com)…'
                    : expectingField === 'phone'
                      ? 'Nepali phone (e.g. 09851134724)…'
                      : expectingField === 'slot'
                        ? 'Click a slot or type time (e.g. 1 or 3:30 PM)…'
                        : bookingActive
                          ? 'Reply with name, email, phone, or a time…'
                          : 'Ask a question about this trip…'
                }
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (validationError) setValidationError('');
                }}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send(undefined, { fromUserInput: true })}
                disabled={busy}
              />
              <button
                type="button"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[color:var(--yh-slate,#0B1220)] text-white transition hover:bg-[color:var(--yh-slate-mid,#152033)] disabled:opacity-45"
                onClick={() => send(undefined, { fromUserInput: true })}
                disabled={busy || !input.trim()}
                aria-label="Send"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <ChatLauncher open={open} onClick={() => setOpen((v) => !v)} />
    </div>
  );
}
