'use client';

import { useTranslation } from '@/hooks/useTranslation';
import { AlertTriangle, Activity, Brain, Wind, Mountain, CheckCircle2, Shield } from 'lucide-react';
import { AboutCard, AboutHero, AboutSectionNav } from '../AboutChrome';

export default function SafetyPageClient() {
  const { t } = useTranslation();

  const hero = t('safety.hero') || {};
  const training = t('safety.training') || {};
  const trainingParagraphs = training.introParagraphs || [];
  const trainingHighlights = training.highlights || [];
  const ams = t('safety.ams') || {};
  const hape = t('safety.hape') || {};
  const hapeSigns = hape.signs || [];
  const hace = t('safety.hace') || {};
  const haceSigns = hace.signs || [];
  const haceActions = hace.actions || [];
  const reminder = t('safety.reminder') || {};

  const toc = [
    { id: 'training', label: training?.title },
    { id: 'ams', label: ams?.title },
    { id: 'hape', label: hape?.title },
    { id: 'hace', label: hace?.title },
  ].filter((item) => item.label);

  return (
    <div className="bg-[var(--yh-snow)]">
      <AboutHero eyebrow={hero?.badge} title={hero?.heading} description={hero?.description} />
      <AboutSectionNav />

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_16rem] lg:px-8 lg:py-10">
        <div className="space-y-5">
          <AboutCard id="training">
            <h2 className="yh-brand mb-4 flex items-center gap-2.5 text-2xl font-bold text-[var(--yh-ink)]">
              <Activity className="h-5 w-5 text-[var(--yh-copper)]" aria-hidden />
              {training?.title}
            </h2>
            <div className="space-y-4 text-base leading-relaxed text-[var(--yh-ink-muted)]">
              {trainingParagraphs.map((paragraph, idx) => (
                <p key={`training-paragraph-${idx}`}>{paragraph}</p>
              ))}
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {trainingHighlights.map((highlight, idx) => (
                <div key={`training-highlight-${idx}`} className="flex items-start gap-3 rounded-[var(--yh-radius-md)] bg-[var(--yh-snow)] p-4">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--yh-copper)]" aria-hidden />
                  <p className="text-sm font-semibold text-[var(--yh-ink)]">{highlight}</p>
                </div>
              ))}
            </div>
          </AboutCard>

          <AboutCard id="ams">
            <h2 className="yh-brand mb-4 flex items-center gap-2.5 text-2xl font-bold text-[var(--yh-ink)]">
              <AlertTriangle className="h-5 w-5 text-[var(--yh-copper)]" aria-hidden />
              {ams?.title}
            </h2>
            <p className="text-base leading-relaxed text-[var(--yh-ink-muted)]">{ams?.description}</p>
          </AboutCard>

          <AboutCard id="hape">
            <h2 className="yh-brand mb-4 flex items-center gap-2.5 text-2xl font-bold text-[var(--yh-ink)]">
              <Wind className="h-5 w-5 text-[var(--yh-copper)]" aria-hidden />
              {hape?.title}
            </h2>
            <div className="space-y-4 text-base leading-relaxed text-[var(--yh-ink-muted)]">
              <p>{hape?.description}</p>
              <p className="font-semibold text-[var(--yh-ink)]">{hape?.note}</p>
              <p className="font-semibold text-[var(--yh-ink)]">{hape?.signsTitle}</p>
              <ul className="space-y-3">
                {hapeSigns.map((sign, idx) => (
                  <li key={`hape-sign-${idx}`} className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--yh-copper)]" aria-hidden />
                    <span>{sign}</span>
                  </li>
                ))}
                {hape?.emergencyNote && (
                  <li className="flex items-start gap-3 font-semibold text-[var(--yh-ink)]">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--yh-copper)]" aria-hidden />
                    <span>{hape.emergencyNote}</span>
                  </li>
                )}
              </ul>
            </div>
          </AboutCard>

          <AboutCard id="hace">
            <h2 className="yh-brand mb-4 flex items-center gap-2.5 text-2xl font-bold text-[var(--yh-ink)]">
              <Brain className="h-5 w-5 text-[var(--yh-copper)]" aria-hidden />
              {hace?.title}
            </h2>
            <div className="space-y-4 text-base leading-relaxed text-[var(--yh-ink-muted)]">
              <p>{hace?.description}</p>
              <p>{hace?.note}</p>
              <p className="font-semibold text-[var(--yh-ink)]">{hace?.signsTitle}</p>
              <ul className="space-y-3">
                {haceSigns.map((sign, idx) => (
                  <li key={`hace-sign-${idx}`} className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--yh-copper)]" aria-hidden />
                    <span>{sign}</span>
                  </li>
                ))}
              </ul>
              <div className="rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] bg-[var(--yh-snow)] p-5">
                <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-[var(--yh-ink)]">
                  <Shield className="h-5 w-5 text-[var(--yh-copper)]" aria-hidden />
                  {hace?.actionsTitle}
                </h3>
                <ul className="space-y-3">
                  {haceActions.map((action, idx) => (
                    <li key={`hace-action-${idx}`} className="flex items-start gap-3 font-medium text-[var(--yh-ink)]">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--yh-copper)]" aria-hidden />
                      <span>{action}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </AboutCard>

          <div className="rounded-[var(--yh-radius-lg)] border border-[var(--yh-copper)]/25 bg-[var(--yh-copper-soft)] p-6">
            <div className="flex items-start gap-4">
              <Mountain className="mt-1 h-6 w-6 shrink-0 text-[var(--yh-copper-deep)]" aria-hidden />
              <div>
                <h2 className="yh-brand text-xl font-bold text-[var(--yh-ink)]">{reminder?.title}</h2>
                <p className="mt-2 text-base leading-relaxed text-[var(--yh-ink)]">{reminder?.description}</p>
              </div>
            </div>
          </div>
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
