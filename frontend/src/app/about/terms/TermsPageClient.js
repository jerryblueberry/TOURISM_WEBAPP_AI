'use client';

import { useTranslation } from '@/hooks/useTranslation';
import { CreditCard, AlertTriangle, RefreshCcw, Lock, Shield } from 'lucide-react';
import { AboutCard, AboutHero, AboutSectionNav } from '../AboutChrome';

export default function TermsPageClient() {
  const { t } = useTranslation();

  const hero = t('terms.hero') || {};
  const reservation = t('terms.reservation') || {};
  const reservationParagraphs = reservation.paragraphs || [];
  const cancellation = t('terms.cancellation') || {};
  const cancellationTimeline = cancellation.timeline || [];
  const refund = t('terms.refund') || {};
  const refundParagraphs = refund.paragraphs || [];
  const confidentiality = t('terms.confidentiality') || {};
  const confidentialityParagraphs = confidentiality.paragraphs || [];
  const confidentialityBullets = confidentiality.bullets || [];

  const toc = [
    { id: 'reservation', label: reservation?.title },
    { id: 'cancellation', label: cancellation?.title },
    { id: 'refund', label: refund?.title },
    { id: 'confidentiality', label: confidentiality?.title },
  ].filter((item) => item.label);

  return (
    <div className="bg-[var(--yh-snow)]">
      <AboutHero eyebrow={hero?.badge} title={hero?.heading} description={hero?.description} />
      <AboutSectionNav />

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_16rem] lg:px-8 lg:py-10">
        <div className="space-y-5">
          <AboutCard id="reservation">
            <h2 className="yh-brand mb-4 flex items-center gap-2.5 text-2xl font-bold text-[var(--yh-ink)]">
              <CreditCard className="h-5 w-5 text-[var(--yh-copper)]" aria-hidden />
              {reservation?.title}
            </h2>
            <div className="space-y-4 text-base leading-relaxed text-[var(--yh-ink-muted)]">
              {reservationParagraphs.map((paragraph, idx) => (
                <p key={`reservation-paragraph-${idx}`}>{paragraph}</p>
              ))}
            </div>
            {reservation?.note && (
              <p className="mt-5 rounded-[var(--yh-radius-md)] border border-[var(--yh-copper)]/25 bg-[var(--yh-copper-soft)] p-4 text-sm font-semibold text-[var(--yh-copper-deep)]">
                {reservation.note}
              </p>
            )}
          </AboutCard>

          <AboutCard id="cancellation">
            <h2 className="yh-brand mb-4 flex items-center gap-2.5 text-2xl font-bold text-[var(--yh-ink)]">
              <AlertTriangle className="h-5 w-5 text-[var(--yh-copper)]" aria-hidden />
              {cancellation?.title}
            </h2>
            <p className="mb-5 text-base leading-relaxed text-[var(--yh-ink-muted)]">{cancellation?.intro}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {cancellationTimeline.map((entry, idx) => (
                <div key={`cancellation-entry-${idx}`} className="rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] bg-[var(--yh-snow)] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--yh-copper-deep)]">{entry?.label}</p>
                  <p className="mt-2 text-lg font-bold text-[var(--yh-ink)]">{entry?.value}</p>
                </div>
              ))}
            </div>
          </AboutCard>

          <AboutCard id="refund">
            <h2 className="yh-brand mb-4 flex items-center gap-2.5 text-2xl font-bold text-[var(--yh-ink)]">
              <RefreshCcw className="h-5 w-5 text-[var(--yh-copper)]" aria-hidden />
              {refund?.title}
            </h2>
            <div className="space-y-4 text-base leading-relaxed text-[var(--yh-ink-muted)]">
              {refundParagraphs.map((paragraph, idx) => (
                <p key={`refund-paragraph-${idx}`}>{paragraph}</p>
              ))}
            </div>
            {refund?.note && (
              <p className="mt-5 rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] bg-[var(--yh-snow)] p-4 text-sm font-semibold text-[var(--yh-ink)]">
                {refund.note}
              </p>
            )}
          </AboutCard>

          <AboutCard id="confidentiality">
            <h2 className="yh-brand mb-4 flex items-center gap-2.5 text-2xl font-bold text-[var(--yh-ink)]">
              <Lock className="h-5 w-5 text-[var(--yh-copper)]" aria-hidden />
              {confidentiality?.title}
            </h2>
            <div className="space-y-4 text-base leading-relaxed text-[var(--yh-ink-muted)]">
              {confidentialityParagraphs.map((paragraph, idx) => (
                <p key={`confidentiality-paragraph-${idx}`}>{paragraph}</p>
              ))}
            </div>
            {confidentiality?.bulletTitle && (
              <>
                <p className="mt-5 text-base font-semibold text-[var(--yh-ink)]">{confidentiality.bulletTitle}</p>
                <ul className="mt-3 space-y-3">
                  {confidentialityBullets.map((bullet, idx) => (
                    <li key={`confidentiality-bullet-${idx}`} className="flex items-start gap-3 text-[var(--yh-ink-muted)]">
                      <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[var(--yh-copper)]" aria-hidden />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </AboutCard>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <nav aria-label={hero?.heading} className="rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white p-5">
            <ul className="space-y-1">
              {toc.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`} className="block rounded-[var(--yh-radius-sm)] px-3 py-2 text-sm font-medium text-[var(--yh-ink-muted)] hover:bg-[var(--yh-copper-soft)] hover:text-[var(--yh-copper-deep)]">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>
      </div>
    </div>
  );
}
