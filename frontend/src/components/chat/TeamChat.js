'use client';

import { useState } from 'react';
import { ArrowLeft, Headset } from 'lucide-react';

export const SESSION_KEY = 'yh_chat_session_v2';
/** Set while the team is involved, so the chat keeps checking for replies on later pages and visits. */
export const TEAM_KEY = 'yh_chat_team';

export const withPeople = (team) => team?.status === 'TEAM';
export const teamActive = (team) => Boolean(team) && team.status !== 'BOT';

const EMAIL = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)*\.[A-Za-z]{2,}$/;
const field =
  'w-full rounded-xl border border-[color:var(--yh-mist-deep,#c5d3e0)] bg-white px-3 py-2.5 text-[13.5px] text-[color:var(--yh-ink,#0B1220)] outline-none transition placeholder:text-[color:var(--yh-ink-muted,#3d4f66)] focus:border-[color:var(--yh-copper,#B85C38)] aria-[invalid=true]:border-red-500';
const label = 'mb-1 block text-[12px] font-semibold text-[color:var(--yh-ink,#0B1220)]';

/** Adds messages the chat does not have yet. The same message can arrive with a reply and with a check for news. */
export function addNew(messages, incoming) {
  const known = new Set(messages.map((m) => m.id).filter(Boolean));
  const fresh = incoming.filter((m) => !known.has(m.id));
  return fresh.length ? [...messages, ...fresh] : messages;
}

/** What the team wrote, as they wrote it, with web addresses made clickable. */
export function TeamText({ text }) {
  return (
    <p className="whitespace-pre-wrap break-words text-[13.5px] leading-relaxed">
      {String(text)
        .split(/(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)])/g)
        .map((part, i) =>
          i % 2 ? (
            <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="font-medium underline underline-offset-2">
              {part}
            </a>
          ) : (
            part
          )
        )}
    </p>
  );
}

export function TeamForm({ question = '', onSend, onClose }) {
  const [form, setForm] = useState({ name: '', email: '', message: question, website: '' });
  const [errors, setErrors] = useState({});
  const [failed, setFailed] = useState('');
  const [sending, setSending] = useState(false);
  const [startedAt] = useState(() => Date.now());

  const bind = (name) => ({
    id: `team-${name}`,
    value: form[name],
    disabled: sending,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `team-${name}-error` : undefined,
    onChange: (e) => {
      const { value } = e.target;
      setForm((f) => ({ ...f, [name]: value }));
      setErrors((x) => ({ ...x, [name]: '' }));
    },
  });
  const problem = (name) =>
    errors[name] ? (
      <p id={`team-${name}-error`} className="mt-1 text-[11.5px] text-red-700">
        {errors[name]}
      </p>
    ) : null;

  async function submit(e) {
    e.preventDefault();
    if (sending) return;
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Please enter your name.';
    if (!EMAIL.test(form.email.trim())) next.email = 'Please enter a valid email address.';
    if (form.message.trim().length < 5) next.message = 'Please write a short message.';
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) {
      document.getElementById(`team-${first}`)?.focus();
      return;
    }
    setSending(true);
    setFailed('');
    try {
      await onSend({ ...form, startedAt });
    } catch (err) {
      setFailed(err.message || 'Your message could not be sent. Please try again.');
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        <button type="button" onClick={onClose} className="-ml-1 inline-flex min-h-8 items-center gap-1 rounded-lg px-1 text-[12px] font-medium text-[color:var(--yh-ink-muted,#3d4f66)] hover:text-[color:var(--yh-copper,#B85C38)]">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
          Back to the chat
        </button>
        <div>
          <p className="text-[15px] font-semibold text-[color:var(--yh-ink,#0B1220)]">Talk to our team</p>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-[color:var(--yh-ink-muted,#3d4f66)]">We reply here in the chat. If you leave, we send the reply to your email.</p>
        </div>
        <div>
          <label htmlFor="team-name" className={label}>
            Your name
          </label>
          <input {...bind('name')} className={field} autoComplete="name" maxLength={100} autoFocus />
          {problem('name')}
        </div>
        <div>
          <label htmlFor="team-email" className={label}>
            Email
          </label>
          <input {...bind('email')} type="email" className={field} autoComplete="email" maxLength={200} placeholder="name@example.com" />
          {problem('email')}
        </div>
        <div>
          <label htmlFor="team-message" className={label}>
            Your message
          </label>
          <textarea {...bind('message')} rows={4} className={`${field} resize-none`} maxLength={2000} />
          {problem('message')}
        </div>
        {/* Hidden from people; bots fill it in. */}
        <input {...bind('website')} className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        {failed && (
          <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-800 ring-1 ring-red-100">
            {failed}
          </p>
        )}
      </div>
      <div className="border-t border-[color:var(--yh-mist-deep,#c5d3e0)] bg-white p-3">
        <button type="submit" disabled={sending} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[color:var(--yh-copper,#B85C38)] text-[13.5px] font-semibold text-white transition hover:brightness-105 disabled:opacity-60">
          <Headset className="h-4 w-4" aria-hidden />
          {sending ? 'Sending…' : 'Send to our team'}
        </button>
      </div>
    </form>
  );
}
