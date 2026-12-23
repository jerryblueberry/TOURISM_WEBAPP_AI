"use client";
import Link from 'next/link';
import { ArrowRight, Compass, HeartHandshake, Route, ShieldCheck } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

const REASONS = [
  { key: 'localExpertise', icon: Compass },
  { key: 'safetyFirst', icon: ShieldCheck },
  { key: 'rightRoute', icon: Route },
  { key: 'sustainableTourism', icon: HeartHandshake },
];

/** Colours and fonts all come from the --yh-* tokens, so this section follows Admin > Theme. */
export default function HomeWhyChooseUs() {
  const { t } = useTranslation();

  return (
    <section aria-labelledby="why-trek-with-us" className="bg-[var(--yh-snow)] py-14 sm:py-16 lg:py-24">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:gap-20 lg:px-8">
        <div className="max-w-xl">
          <h2 id="why-trek-with-us" className="yh-brand text-balance text-3xl font-bold leading-tight text-[var(--yh-ink)] sm:text-4xl">
            {t('home.whyChooseUs.heading')}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[var(--yh-ink-muted)] sm:text-lg">{t('home.whyChooseUs.description')}</p>
          <Link
            href="/about/team"
            className="group mt-6 inline-flex min-h-[2.75rem] items-center gap-2 rounded-sm text-base font-semibold text-[var(--yh-copper-deep)] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yh-copper)] focus-visible:ring-offset-4"
          >
            {t('home.whyChooseUs.teamLink')}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>

        <ul className="grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:gap-y-12">
          {REASONS.map(({ key, icon: Icon }) => (
            <li key={key} className="flex gap-4 border-t border-[var(--yh-line)] pt-6 sm:block">
              <Icon className="h-6 w-6 flex-shrink-0 text-[var(--yh-copper)]" strokeWidth={1.5} aria-hidden />
              <div className="sm:mt-4">
                <h3 className="text-lg font-semibold leading-snug text-[var(--yh-ink)]">{t(`home.whyChooseUs.features.${key}.title`)}</h3>
                <p className="mt-2 text-base leading-relaxed text-[var(--yh-ink-muted)]">
                  {t(`home.whyChooseUs.features.${key}.description`)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
