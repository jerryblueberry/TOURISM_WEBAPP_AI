'use client';

import { useState } from 'react';
import { getApiBaseUrl } from '@/lib/apiClient';

export default function InquiryForm({ trekId, whatsappNumber }) {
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
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="font-serif text-2xl text-slate-900 mb-2">Check availability</h3>
      <p className="text-slate-600 text-sm mb-4">
        Tell us your dates — we reply quickly on email or WhatsApp.
      </p>
      {status === 'done' ? (
        <p className="text-emerald-700 font-medium">Thanks — we received your inquiry.</p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-3">
          <input name="website" className="hidden" tabIndex={-1} autoComplete="off" />
          <input
            required
            name="name"
            placeholder="Your name"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
          <input
            required
            type="email"
            name="email"
            placeholder="Email"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
          <input
            name="phone"
            placeholder="Phone / WhatsApp"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
          <input
            name="travelerCountry"
            placeholder="Your country"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
          <textarea
            name="message"
            rows={4}
            placeholder="Preferred dates, group size, questions"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
          <label className="flex items-start gap-2 text-sm text-slate-600">
            <input required type="checkbox" name="consent" className="mt-1" />
            I agree to be contacted about this trip and accept the privacy policy.
          </label>
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <button
            type="submit"
            disabled={status === 'loading'}
            className="w-full rounded-lg bg-slate-900 text-white py-2.5 font-medium hover:bg-slate-800 disabled:opacity-60"
          >
            {status === 'loading' ? 'Sending…' : 'Send inquiry'}
          </button>
        </form>
      )}
      {whatsappNumber && (
        <a
          href={`https://wa.me/${whatsappNumber.replace(/[^\d]/g, '')}`}
          target="_blank"
          rel="noreferrer"
          onClick={trackWhatsApp}
          className="mt-3 block text-center rounded-lg border border-emerald-600 text-emerald-700 py-2.5 font-medium hover:bg-emerald-50"
        >
          Chat on WhatsApp
        </a>
      )}
    </div>
  );
}
