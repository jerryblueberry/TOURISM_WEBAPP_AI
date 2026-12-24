'use client';

import { useState } from 'react';
import { getApiBaseUrl } from '@/lib/apiClient';
import { useTranslation } from '@/hooks/useTranslation';

const field =
  'w-full rounded-lg border border-[var(--yh-line)] bg-white px-3 py-2 text-[var(--yh-ink)] placeholder:text-[var(--yh-muted)]';

export default function InquiryForm({ trekId, whatsappNumber }) {
  const { t } = useTranslation();
  const ui = (key) => t(`trek.ui.${key}`);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  async function onSubmit(e) {
    e.preventDefault();
    setStatus('loading');
    setError('');
    const fd = new FormData(e.currentTarget);
    const params = new URLSearchParams(window.location.search);
    const body = {
      name: fd.get('name'),
      email: fd.get('email'),
      phone: fd.get('phone') || undefined,
      message: fd.get('message') || undefined,
      trekId: trekId || undefined,
      consent: fd.get('consent') === 'on',
      website: fd.get('website') || '',
      landingPath: window.location.pathname,
      referrer: document.referrer || undefined,
      utmSource: params.get('utm_source') || undefined,
      utmMedium: params.get('utm_medium') || undefined,
      utmCampaign: params.get('utm_campaign') || undefined,
      travelerCountry: fd.get('travelerCountry') || undefined,
    };

    try {
      const res = await fetch(`${getApiBaseUrl()}/inquiries`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed');
      setStatus('done');
      e.currentTarget.reset();
    } catch (err) {
      setError(err.message);
      setStatus('idle');
    }
  }

  async function trackWhatsApp() {
    try {
      await fetch(`${getApiBaseUrl()}/inquiries/whatsapp-click`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ trekId, landingPath: window.location.pathname }),
      });
    } catch {
      // ignore
    }
  }

  return (
    <div>
      <h3 className="yh-brand mb-2 text-xl font-bold text-[var(--yh-ink)]">{ui('inquiryTitle')}</h3>
      <p className="mb-4 text-sm leading-6 text-[var(--yh-muted)]">{ui('inquiryIntro')}</p>
      {status === 'done' ? (
        <p className="font-medium text-[var(--yh-ink)]">{ui('inquiryThanks')}</p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-3">
          <input name="website" className="hidden" tabIndex={-1} autoComplete="off" />
          <input required name="name" aria-label={ui('inquiryName')} placeholder={ui('inquiryName')} className={field} />
          <input required type="email" name="email" aria-label={ui('inquiryEmail')} placeholder={ui('inquiryEmail')} className={field} />
          <input name="phone" aria-label={ui('inquiryPhone')} placeholder={ui('inquiryPhone')} className={field} />
          <input name="travelerCountry" aria-label={ui('inquiryCountry')} placeholder={ui('inquiryCountry')} className={field} />
          <textarea
            name="message"
            rows={4}
            aria-label={ui('inquiryMessage')}
            placeholder={ui('inquiryMessage')}
            className={field}
          />
          <label className="flex items-start gap-2 text-sm leading-6 text-[var(--yh-ink-muted)]">
            <input required type="checkbox" name="consent" className="mt-1" />
            {ui('inquiryConsent')}
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={status === 'loading'}
            className="w-full rounded-lg bg-[var(--yh-slate)] py-2.5 font-medium text-white disabled:opacity-60"
          >
            {status === 'loading' ? ui('inquirySending') : ui('inquirySend')}
          </button>
        </form>
      )}
      {whatsappNumber && (
        <a
          href={`https://wa.me/${whatsappNumber.replace(/[^\d]/g, '')}`}
          target="_blank"
          rel="noreferrer"
          onClick={trackWhatsApp}
          className="mt-3 block rounded-lg border border-emerald-600 py-2.5 text-center font-medium text-emerald-700 hover:bg-emerald-50"
        >
          {ui('inquiryWhatsapp')}
        </a>
      )}
    </div>
  );
}
