'use client';

import Image from '@/components/SiteImage';
import Link from 'next/link';
import { useLanguage } from '@/app/contexts/LanguageContext';
import { useTranslation } from '@/hooks/useTranslation';
import { getTranslatedTrek } from '@/lib/translationHelpers/trek';
import { SectionHeader, TrekCard } from '@/app/components/yh/primitives';
import RegionsFilters from './RegionsFilters';

const PHONE = '+977 9851134724';

function accessibilityLabel(value, t) {
  if (!value) return '';
  const key = `home.featuredRegions.accessibility.${value}`;
  const translated = t(key);
  if (translated && translated !== key) return translated;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function difficultyLabel(difficulty, t) {
  if (!difficulty) return '';
  const normalized = String(difficulty).toLowerCase() === 'expert' ? 'extreme' : String(difficulty).toLowerCase();
  const key = `common.difficulty.${normalized}`;
  const translated = t(key);
  if (translated && translated !== key) return translated;
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

function hrefFor(query, page) {
  const params = new URLSearchParams();
  if (query.country) params.set('country', query.country);
  if (query.accessibility) params.set('accessibility', query.accessibility);
  if (query.featured) params.set('featured', 'true');
  if (query.sort && query.sort !== 'name') params.set('sort', query.sort);
  if (page > 1) params.set('page', String(page));
  const search = params.toString();
  return search ? `/regions?${search}` : '/regions';
}

function Pager({ pagination, query, labels }) {
  if (!pagination || pagination.pages <= 1) return null;
  const pages = Array.from({ length: pagination.pages }, (_, index) => index + 1);
  return (
    <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label={labels.pagination}>
      {pagination.hasPrevPage && (
        <Link
          href={hrefFor(query, pagination.page - 1)}
          className="inline-flex h-11 items-center rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] bg-white px-4 text-sm font-semibold text-[var(--yh-ink)]"
        >
          {labels.previous}
        </Link>
      )}
      {pages.map((page) => (
        <Link
          key={page}
          href={hrefFor(query, page)}
          aria-current={page === pagination.page ? 'page' : undefined}
          className={`inline-flex h-11 min-w-11 items-center justify-center rounded-[var(--yh-radius-md)] border px-3 text-sm font-semibold ${
            page === pagination.page
              ? 'border-[var(--yh-copper)] bg-[var(--yh-copper-soft)] text-[var(--yh-copper-deep)]'
              : 'border-[var(--yh-line)] bg-white text-[var(--yh-ink)]'
          }`}
        >
          {page}
        </Link>
      ))}
      {pagination.hasNextPage && (
        <Link
          href={hrefFor(query, pagination.page + 1)}
          className="inline-flex h-11 items-center rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] bg-white px-4 text-sm font-semibold text-[var(--yh-ink)]"
        >
          {labels.next}
        </Link>
      )}
    </nav>
  );
}

export default function RegionsPageContent({ data }) {
  const { language } = useLanguage();
  const { t } = useTranslation();
  const ui = (key, params) => t(`regionsIndex.${key}`, params);
  const query = data.query || {};
  const pagination = data.pagination || {};
  const stats = data.stats || {};
  const total = pagination.total || 0;
  const start = total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const end = Math.min(total, pagination.page * pagination.limit);
  const numberLocale = language === 'fr' ? 'fr-FR' : 'en-US';

  const accessibilityOptions = (data.filters?.accessibility || []).map((value) => ({
    value,
    label: accessibilityLabel(value, t),
  }));

  const regions = (data.regions || []).map((region) => {
    const translated = region.translations?.[language] || {};
    return {
      ...region,
      name: translated.name || region.name,
      shortDescription: translated.shortDescription || region.shortDescription,
    };
  });

  const treks = (data.treks || []).map((trek) => {
    const translated = getTranslatedTrek(trek, language) || trek;
    return {
      ...translated,
      difficulty: difficultyLabel(translated.difficulty || trek.difficulty, t),
      place: translated.place || trek.place,
    };
  });

  const statItems = [
    [stats.regions, stats.regions === 1 ? ui('regionOne') : ui('regions')],
    [stats.treks, stats.treks === 1 ? ui('trekOne') : ui('treks')],
    [stats.countries, stats.countries === 1 ? ui('countryOne') : ui('countries')],
    [stats.featured, ui('featured')],
  ];

  return (
    <main className="bg-[var(--yh-snow)]">
      {data.heroImage ? (
        <section className="relative min-h-[52vh] w-full overflow-hidden bg-[var(--yh-slate)] sm:min-h-[58vh]">
          <div className="absolute inset-0">
            <Image
              src={data.heroImage}
              alt={ui('heroAlt')}
              fill
              className="object-cover object-center"
              priority
              sizes="100vw"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgb(var(--brand-slate-rgb, 11 18 32) / 0.35) 0%, rgb(var(--brand-slate-rgb, 11 18 32) / 0.18) 42%, rgb(var(--brand-slate-rgb, 11 18 32) / 0.62) 100%)',
              }}
            />
          </div>
          <div className="relative z-10 flex min-h-[52vh] w-full items-end sm:min-h-[58vh] sm:items-center">
            <div className="mx-auto w-full max-w-5xl px-5 pb-12 pt-24 sm:px-8 sm:pb-14 md:px-10">
              <p className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-[var(--yh-mist)]">{ui('eyebrow')}</p>
              <h1 className="yh-brand mb-4 text-[clamp(2.2rem,6vw,4.25rem)] font-bold leading-[1.04] tracking-[-0.02em] text-white">
                {ui('title')}
              </h1>
              <p className="mb-8 max-w-2xl text-base leading-relaxed text-[rgba(220,230,239,0.92)] sm:text-lg">
                {ui('intro', { count: stats.regions || total })}
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <a href="#regions" className="yh-cta-primary">{ui('browse')}</a>
                <Link href="/contact" className="yh-cta-secondary">{ui('planTrip')}</Link>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="border-b border-[var(--yh-line)] bg-white">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper)]">{ui('eyebrow')}</p>
            <h1 className="yh-brand mt-3 max-w-3xl text-4xl font-bold leading-tight text-[var(--yh-ink)] sm:text-5xl">{ui('title')}</h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-[var(--yh-ink-muted)] sm:text-lg">{ui('intro', { count: stats.regions || total })}</p>
          </div>
        </section>
      )}

      <section className="border-b border-[var(--yh-line)] bg-white" aria-label={ui('regions')}>
        <ul className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-[var(--yh-line)] sm:grid-cols-4 sm:divide-y-0">
          {statItems.map(([value, label]) => (
            <li key={label} className="px-4 py-4 sm:px-6 sm:py-5">
              <span className="block text-xl font-semibold tabular-nums text-[var(--yh-ink)] sm:text-2xl">{value}</span>
              <span className="block text-xs font-medium text-[var(--yh-muted)] sm:text-sm">{label}</span>
            </li>
          ))}
        </ul>
      </section>

      <RegionsFilters
        countries={data.filters?.countries || []}
        accessibilityOptions={accessibilityOptions}
        country={query.country || ''}
        accessibility={query.accessibility || ''}
        featured={Boolean(query.featured)}
        sort={query.sort || 'name'}
        resultLabel={total === 1 ? ui('resultsOne') : ui('results', { count: total })}
        labels={{
          filterBy: ui('filterBy'),
          showFilters: ui('showFilters'),
          hideFilters: ui('hideFilters'),
          country: ui('country'),
          accessibility: ui('accessibility'),
          sort: ui('sort'),
          allCountries: ui('allCountries'),
          allAccessibility: ui('allAccessibility'),
          sortName: ui('sortName'),
          sortTreks: ui('sortTreks'),
          sortAltitude: ui('sortAltitude'),
          featuredOnly: ui('featuredOnly'),
          clear: ui('clear'),
        }}
      />

      <section id="regions" className="scroll-mt-24">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
          <SectionHeader title={ui('listingTitle')} intro={ui('listingIntro')} />
          {total > 0 && (
            <p className="mb-6 text-sm font-medium text-[var(--yh-muted)]">
              {ui('showing', { start, end, total })}
            </p>
          )}
          {regions.length > 0 ? (
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {regions.map((region) => (
                <li key={region.slug}>
                  <Link
                    href={`/${region.country}/${region.slug}`}
                    className="group flex h-full flex-col overflow-hidden rounded-xl border border-[var(--yh-line)] bg-white transition-colors hover:border-[var(--yh-copper)]"
                  >
                    <div className="relative aspect-[16/10] bg-[var(--yh-mist)]">
                      {region.image && (
                        <Image
                          src={region.image}
                          alt={region.name || ''}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="object-cover"
                          loading="lazy"
                        />
                      )}
                      {region.accessibility ? (
                        <span className="absolute left-3 top-3 rounded-md bg-white px-2.5 py-1 text-xs font-semibold capitalize text-[var(--yh-ink)]">
                          {accessibilityLabel(region.accessibility, t)}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--yh-muted)]">
                        {region.countryName || region.country}
                      </p>
                      <h3 className="mt-1 text-lg font-semibold text-[var(--yh-ink)] group-hover:text-[var(--yh-copper-deep)]">{region.name}</h3>
                      {region.shortDescription ? (
                        <p className="mt-2 line-clamp-2 text-[15px] leading-6 text-[var(--yh-muted)]">{region.shortDescription}</p>
                      ) : null}
                      <p className="mt-auto pt-4 text-sm font-medium text-[var(--yh-ink)]">
                        {region.trekCount} {region.trekCount === 1 ? ui('trekOne') : ui('treks')}
                        {region.altitudeMax ? `  ·  ${region.altitudeMax.toLocaleString(numberLocale)} m` : ''}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="rounded-xl border border-[var(--yh-line)] bg-white px-5 py-10 text-center">
              <h2 className="text-xl font-semibold text-[var(--yh-ink)]">{ui('emptyTitle')}</h2>
              <p className="mx-auto mt-2 max-w-lg text-[15px] leading-6 text-[var(--yh-muted)]">{ui('emptyText')}</p>
              <Link href="/regions" className="yh-cta-primary mt-6">{ui('clear')}</Link>
            </div>
          )}
          <Pager
            pagination={pagination}
            query={query}
            labels={{ previous: ui('previous'), next: ui('next'), pagination: ui('pagination') }}
          />
        </div>
      </section>

      {treks.length > 0 && (
        <section className="border-t border-[var(--yh-line)] bg-white">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
            <div className="mb-8 sm:mb-10">
              <div className="flex items-center justify-between gap-4">
                <h2 className="yh-brand text-[1.75rem] font-bold leading-tight text-[var(--yh-ink)] sm:text-[2.125rem]">
                  {ui('treksTitle')}
                </h2>
                <Link href="/treks" className="shrink-0 text-sm font-semibold text-[var(--yh-copper-deep)] underline underline-offset-4">
                  {ui('allTreksLink')}
                </Link>
              </div>
              <p className="mt-3 max-w-2xl text-base leading-7 text-[var(--yh-muted)]">{ui('treksIntro')}</p>
            </div>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {treks.map((trek) => (
                <li key={trek._id || trek.slug}>
                  <TrekCard
                    trek={trek}
                    href={`/${trek.country}/${trek.region}/${trek.slug}`}
                    daysLabel={trek.duration === 1 ? ui('dayOne') : ui('days')}
                    fromLabel={ui('from')}
                    numberLocale={numberLocale}
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="bg-[var(--yh-slate)] text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-14 sm:px-6 sm:py-16 md:flex-row md:items-center md:justify-between lg:px-8">
          <div className="max-w-xl">
            <h2 className="yh-brand text-[1.75rem] font-bold leading-tight sm:text-3xl">{ui('ctaTitle')}</h2>
            <p className="mt-3 text-base leading-7 text-[var(--yh-mist)]">{ui('ctaBody')}</p>
            <p className="mt-4 text-sm text-[var(--yh-mist-deep)]">
              {ui('ctaCall')}:{' '}
              <a href={`tel:${PHONE.replace(/\s/g, '')}`} className="font-semibold text-white underline underline-offset-4">
                {PHONE}
              </a>
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/contact" className="yh-cta-primary">{ui('planTrip')}</Link>
            <a href="#regions" className="yh-cta-secondary">{ui('browse')}</a>
          </div>
        </div>
      </section>
    </main>
  );
}
