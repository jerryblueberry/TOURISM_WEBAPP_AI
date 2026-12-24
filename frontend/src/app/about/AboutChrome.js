'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslation } from '@/hooks/useTranslation';

const LINKS = [
  { href: '/about/team', labelKey: 'menu.ourTeam' },
  { href: '/about/legal', labelKey: 'menu.legalDocuments' },
  { href: '/about/terms', labelKey: 'menu.termsConditions' },
  { href: '/about/safety', labelKey: 'menu.safetyStandards' },
];

export function AboutSectionNav() {
  const pathname = usePathname();
  const { t } = useTranslation();

  return (
    <nav aria-label={t('menu.aboutUs')} className="border-b border-[var(--yh-line)] bg-white">
      <div className="-mx-0 flex gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none] sm:mx-auto sm:max-w-6xl sm:flex-wrap sm:overflow-visible sm:px-6 lg:px-8 [&::-webkit-scrollbar]:hidden">
        {LINKS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex min-h-11 shrink-0 items-center rounded-[var(--yh-radius-md)] border px-3.5 text-sm font-semibold ${
                active
                  ? 'border-[var(--yh-slate)] bg-[var(--yh-slate)] text-white'
                  : 'border-[var(--yh-line)] bg-white text-[var(--yh-ink)] hover:bg-[var(--yh-snow)]'
              }`}
            >
              {t(item.labelKey)}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function AboutHero({ eyebrow, title, description }) {
  return (
    <section className="border-b border-[var(--yh-line)] bg-white">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {eyebrow ? <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper)]">{eyebrow}</p> : null}
        <h1 className="yh-brand mt-3 max-w-3xl text-4xl font-bold leading-tight text-[var(--yh-ink)] sm:text-5xl">{title}</h1>
        {description ? <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--yh-ink-muted)] sm:text-lg">{description}</p> : null}
      </div>
    </section>
  );
}

export function AboutCard({ id, children, className = '' }) {
  return (
    <section id={id} className={`scroll-mt-28 rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white p-6 sm:p-7 ${className}`}>
      {children}
    </section>
  );
}
