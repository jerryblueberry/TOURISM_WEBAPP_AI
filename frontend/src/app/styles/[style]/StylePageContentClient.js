'use client';

import { lazy, Suspense, useMemo } from 'react';
import Image from '@/components/SiteImage';
import Link from 'next/link';
import { useLanguage } from '@/app/contexts/LanguageContext';
import { useTranslation } from '@/hooks/useTranslation';
import { getTranslatedTravelStyle } from '@/lib/translationHelpers/travelStyle';
import { getTranslatedTrek } from '@/lib/translationHelpers/trek';
import { getTranslatedTour } from '@/lib/translationHelpers/tour';
import { SectionHeader, TrekCard } from '@/app/components/yh/primitives';
import StyleFilters from './StyleFilters';

// Below the fold, so it loads separately from the rest of the page
const TrekMedia = lazy(() => import('@/app/components/TrekMedia'));

const PHONE = '+977 9851134724';

function difficultyLabel(difficulty, t) {
  if (!difficulty) return '';
  const normalized = String(difficulty).toLowerCase() === 'expert' ? 'extreme' : String(difficulty).toLowerCase();
  const key = `common.difficulty.${normalized}`;
  const translated = t(key);
  if (translated && translated !== key) return translated;
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

function TourCard({ tour, daysLabel, dayOneLabel, fromLabel }) {
  const price = tour.pricing?.priceFrom || tour.priceFrom;
  const image = tour.featuredImage || tour.heroImage?.url;
  return (
    <Link
      href={`/tours/${tour.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-[var(--yh-line)] bg-white transition-colors hover:border-[var(--yh-copper)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yh-copper)] focus-visible:ring-offset-2"
    >
      <div className="relative aspect-[16/10] max-h-72 overflow-hidden bg-[var(--yh-mist)]">
        {image && (
          <Image
            src={image}
            alt={tour.title || ''}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            loading="lazy"
          />
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 text-lg font-semibold leading-snug text-[var(--yh-ink)] group-hover:text-[var(--yh-copper-deep)]">
          {tour.title}
        </h3>
        <p className="mt-1.5 text-sm text-[var(--yh-muted)]">
          {[tour.place || null, tour.duration ? `${tour.duration} ${tour.duration === 1 ? dayOneLabel : daysLabel}` : null].filter(Boolean).join('  ·  ')}
        </p>
        {(tour.shortDescription || tour.description) && (
          <p className="mt-3 line-clamp-2 text-[15px] leading-6 text-[var(--yh-muted)]">
            {tour.shortDescription || tour.description}
          </p>
        )}
        {price ? (
          <p className="mt-auto pt-4 text-sm text-[var(--yh-muted)]">
            {fromLabel} <span className="text-base font-semibold text-[var(--yh-ink)]">${Number(price).toLocaleString('en-US')}</span>
          </p>
        ) : null}
      </div>
    </Link>
  );
}

function RelatedStyleCard({ style, labels }) {
  const count = style.totalCount || 0;
  return (
    <Link
      href={`/styles/${style.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-[var(--yh-line)] bg-white transition-colors hover:border-[var(--yh-copper)]"
    >
      <div className="relative aspect-[16/10] bg-[var(--yh-mist)]">
        {style.heroImage && (
          <Image
            src={style.heroImage}
            alt={style.heroImageAlt || style.name || ''}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover"
            loading="lazy"
          />
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--yh-copper-deep)]">
          {style.featured ? labels.featured : style.category}
        </p>
        <h3 className="yh-brand mt-2 text-xl font-bold leading-snug text-[var(--yh-ink)] group-hover:text-[var(--yh-copper-deep)]">
          {style.name}
        </h3>
        {style.description ? (
          <p className="mt-2 line-clamp-2 text-[15px] leading-6 text-[var(--yh-muted)]">{style.description}</p>
        ) : null}
        <p className="mt-auto pt-4 text-sm font-medium text-[var(--yh-ink)]">
          {count} {count === 1 ? labels.tripOne : labels.experiences} · {labels.explore}
        </p>
      </div>
    </Link>
  );
}

function Pager({ pagination, hrefFor, labels, pageLabel }) {
  if (!pagination || pagination.pages <= 1) return null;
  return (
    <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
      {pagination.hasPrevPage && (
        <Link
          href={hrefFor(pagination.page - 1)}
          className="inline-flex h-11 items-center rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] bg-white px-4 text-sm font-semibold text-[var(--yh-ink)]"
        >
          {labels.previous}
        </Link>
      )}
      <span className="text-sm font-medium text-[var(--yh-muted)]">
        {pageLabel(pagination.page, pagination.pages)}
      </span>
      {pagination.hasNextPage && (
        <Link
          href={hrefFor(pagination.page + 1)}
          className="inline-flex h-11 items-center rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] bg-white px-4 text-sm font-semibold text-[var(--yh-ink)]"
        >
          {labels.next}
        </Link>
      )}
    </div>
  );
}

export default function StylePageContentClient({
  styleData,
  initialTranslatedStyle,
  treksData,
  toursData,
  relatedStyles,
  heroImage,
  resolvedSearchParams,
  photos = [],
  photoSettings,
}) {
  const { language } = useLanguage();
  const { t } = useTranslation();
  const ui = (key, params) => t(`stylePage.${key}`, params);

  const translatedStyle = useMemo(() => {
    if (!styleData) return initialTranslatedStyle;
    return getTranslatedTravelStyle(styleData, language) || initialTranslatedStyle;
  }, [styleData, language, initialTranslatedStyle]);

  const difficulty = resolvedSearchParams.difficulty || '';
  const country = resolvedSearchParams.country || '';
  const trekCount = treksData.pagination?.total || 0;
  const tourCount = toursData.pagination?.total || 0;
  const totalCount = trekCount + tourCount;
  const title = (() => {
    const hasFrenchHeroTitle =
      language === 'fr' &&
      translatedStyle.hero?.title &&
      styleData.hero?.title &&
      translatedStyle.hero.title !== styleData.hero.title;
    if (hasFrenchHeroTitle) return translatedStyle.hero.title;
    return translatedStyle.name || styleData.name;
  })();
  const summary =
    translatedStyle.hero?.subtitle ||
    translatedStyle.description ||
    translatedStyle.shortDescription ||
    styleData.description ||
    '';

  const difficultyOptions = [...new Set([
    ...(treksData.filters?.difficulties || []),
    ...(toursData.filters?.difficulties || []),
  ])].map((value) => ({ value, label: difficultyLabel(value, t) }));
  const countries = [];
  const seenCountries = new Set();
  for (const item of [...(treksData.filters?.countries || []), ...(toursData.filters?.countries || [])]) {
    const option = typeof item === 'string' ? { value: item, label: item } : item;
    if (!option?.value || seenCountries.has(option.value)) continue;
    seenCountries.add(option.value);
    countries.push(option);
  }

  const queryFor = (page) => {
    const params = new URLSearchParams();
    if (difficulty) params.set('difficulty', difficulty);
    if (country) params.set('country', country);
    if (page > 1) params.set('page', String(page));
    const query = params.toString();
    return query ? `?${query}` : '?';
  };

  const translatedTreks = (treksData.treks || []).map((trek) => {
    const translated = getTranslatedTrek(trek, language) || trek;
    return {
      ...translated,
      difficulty: difficultyLabel(translated.difficulty || trek.difficulty, t),
      place: translated.place || trek.place,
    };
  });
  const translatedTours = (toursData.tours || []).map((tour) => getTranslatedTour(tour, language) || tour);
  const translatedRelated = (relatedStyles || []).map((style) => {
    const translated = getTranslatedTravelStyle(style, language) || style;
    return {
      ...style,
      name: translated.name || style.name,
      description: translated.description || style.description,
      category: translated.category || style.category,
    };
  });

  const stats = [
    trekCount > 0 ? [trekCount === 1 ? ui('trekOne') : ui('treks'), trekCount, '#trips'] : null,
    tourCount > 0 ? [tourCount === 1 ? ui('tourOne') : ui('tours'), tourCount, '#trips'] : null,
    [totalCount === 1 ? ui('tripOne') : ui('experiences'), totalCount, '#trips'],
  ].filter(Boolean);

  const features = (translatedStyle.features || [])
    .map((feature) => (typeof feature === 'string' ? feature : feature?.title || feature?.name || feature?.description || ''))
    .filter(Boolean);
  const reasons = translatedStyle.whyChoose?.reasons || [];
  const faqs = (translatedStyle.faqs || []).filter((faq) => faq?.question && faq?.answer);
  const hasFilters = difficultyOptions.length > 0 || countries.length > 0;
  const showEmpty = translatedTreks.length === 0 && translatedTours.length === 0;

  return (
    <main className="bg-[var(--yh-snow)]">
      {heroImage ? (
        <section className="relative min-h-[68vh] w-full overflow-hidden bg-[var(--yh-slate)] sm:min-h-[74vh]">
          <div className="absolute inset-0">
            <Image
              src={heroImage}
              alt={translatedStyle.hero?.image?.alt || title}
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
          <div className="relative z-10 flex min-h-[68vh] w-full items-end sm:min-h-[74vh] sm:items-center">
            <div className="mx-auto w-full max-w-5xl px-5 pb-14 pt-28 sm:px-8 sm:pb-16 md:px-10">
              <p className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-[var(--yh-mist)]">
                {translatedStyle.category || ui('eyebrow')}
              </p>
              <h1 className="yh-brand mb-4 text-[clamp(2.4rem,6.5vw,4.75rem)] font-bold leading-[1.04] tracking-[-0.02em] text-white">
                {title}
              </h1>
              {summary ? (
                <p className="mb-8 max-w-2xl text-base leading-relaxed text-[rgba(220,230,239,0.92)] sm:text-lg">
                  {summary}
                </p>
              ) : null}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <a href="#trips" className="yh-cta-primary">{ui('browse')}</a>
                <Link href="/contact" className="yh-cta-secondary">{ui('planTrip')}</Link>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="border-b border-[var(--yh-line)] bg-white">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper)]">
              {translatedStyle.category || ui('eyebrow')}
            </p>
            <h1 className="yh-brand mt-3 max-w-3xl text-4xl font-bold leading-tight text-[var(--yh-ink)] sm:text-5xl">{title}</h1>
            {summary ? <p className="mt-4 max-w-2xl text-base leading-7 text-[var(--yh-ink-muted)] sm:text-lg">{summary}</p> : null}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#trips" className="yh-cta-primary">{ui('browse')}</a>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] bg-white px-6 py-3.5 text-[0.95rem] font-semibold text-[var(--yh-ink)]"
              >
                {ui('planTrip')}
              </Link>
            </div>
          </div>
        </section>
      )}

      <section className="border-b border-[var(--yh-line)] bg-white" aria-label={ui('experiences')}>
        <ul className={`mx-auto grid max-w-7xl divide-x divide-[var(--yh-line)] ${stats.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
          {stats.map(([label, value, href]) => (
            <li key={label}>
              <a href={href} className="block px-4 py-4 hover:bg-[var(--yh-snow)] sm:px-6 sm:py-5">
                <span className="block text-xl font-semibold tabular-nums text-[var(--yh-ink)] sm:text-2xl">{value}</span>
                <span className="block text-xs font-medium text-[var(--yh-muted)] sm:text-sm">{label}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      {features.length > 0 && (
        <section className="border-b border-[var(--yh-line)] bg-[var(--yh-snow)]">
          <div className="mx-auto flex max-w-7xl flex-wrap gap-2 px-4 py-5 sm:px-6 lg:px-8">
            {features.slice(0, 8).map((feature) => (
              <span key={feature} className="rounded-full border border-[var(--yh-line)] bg-white px-3 py-1 text-sm text-[var(--yh-ink)]">
                {feature}
              </span>
            ))}
          </div>
        </section>
      )}

      {hasFilters && (
        <StyleFilters
          difficulties={difficultyOptions}
          countries={countries}
          difficulty={difficulty}
          country={country}
          resultLabel={totalCount === 1 ? ui('resultsOne') : ui('results', { count: totalCount })}
          labels={{
            filterBy: ui('filterBy'),
            difficulty: ui('difficulty'),
            country: ui('country'),
            allDifficulties: ui('allDifficulties'),
            allCountries: ui('allCountries'),
            clear: ui('clear'),
          }}
        />
      )}

      <section id="trips" className="scroll-mt-24">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
          {translatedTreks.length > 0 && (
            <div className={translatedTours.length > 0 ? 'mb-12' : ''}>
              <SectionHeader title={ui('treksTitle')} intro={ui('listingIntro')} />
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {translatedTreks.map((trek) => (
                  <li key={trek._id || trek.slug}>
                    <TrekCard
                      trek={trek}
                      href={`/${trek.country}/${trek.region}/${trek.slug}`}
                      daysLabel={ui('days')}
                      fromLabel={ui('from')}
                    />
                  </li>
                ))}
              </ul>
              <Pager
                pagination={treksData.pagination}
                hrefFor={queryFor}
                labels={{ previous: ui('previous'), next: ui('next') }}
                pageLabel={(page, pages) => ui('pageOf', { page, pages })}
              />
            </div>
          )}

          {translatedTours.length > 0 && (
            <div>
              <SectionHeader title={ui('toursTitle')} intro={translatedTreks.length > 0 ? undefined : ui('listingIntro')} />
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {translatedTours.map((tour) => (
                  <li key={tour._id || tour.slug}>
                    <TourCard tour={tour} daysLabel={ui('days')} dayOneLabel={ui('dayOne')} fromLabel={ui('from')} />
                  </li>
                ))}
              </ul>
              <Pager
                pagination={toursData.pagination}
                hrefFor={queryFor}
                labels={{ previous: ui('previous'), next: ui('next') }}
                pageLabel={(page, pages) => ui('pageOf', { page, pages })}
              />
            </div>
          )}

          {showEmpty && (
            <div className="rounded-xl border border-[var(--yh-line)] bg-white px-6 py-12 text-center">
              <h2 className="yh-brand text-2xl font-bold text-[var(--yh-ink)]">{ui('emptyTitle')}</h2>
              <p className="mx-auto mt-3 max-w-md text-base leading-7 text-[var(--yh-muted)]">{ui('emptyText')}</p>
            </div>
          )}
        </div>
      </section>

      {reasons.length > 0 && (
        <section className="border-t border-[var(--yh-line)] bg-white">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
            <SectionHeader title={translatedStyle.whyChoose?.title || ui('whyTitle', { name: title })} />
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {reasons.map((reason) => (
                <li key={reason.title} className="rounded-xl border border-[var(--yh-line)] bg-[var(--yh-snow)] p-5">
                  <h3 className="text-lg font-semibold text-[var(--yh-ink)]">{reason.title}</h3>
                  {reason.description ? <p className="mt-2 text-[15px] leading-6 text-[var(--yh-muted)]">{reason.description}</p> : null}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {photos.length > 0 && (
        <section id="gallery" className="scroll-mt-24 border-t border-[var(--yh-line)] bg-white">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
            <SectionHeader title={ui('gallery')} />
            <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-[var(--yh-mist)]" />}>
              <TrekMedia images={photos} settings={photoSettings} kind="photos" title={translatedStyle.name} />
            </Suspense>
          </div>
        </section>
      )}

      {faqs.length > 0 && (
        <section className="border-t border-[var(--yh-line)] bg-[var(--yh-snow)]">
          <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
            <SectionHeader title={ui('faqTitle', { name: title })} />
            <div className="space-y-3">
              {faqs.map((faq) => (
                <details key={faq.question} className="rounded-xl border border-[var(--yh-line)] bg-white px-5 py-4">
                  <summary className="cursor-pointer text-base font-semibold text-[var(--yh-ink)]">{faq.question}</summary>
                  <p className="mt-3 text-[15px] leading-6 text-[var(--yh-muted)]">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}

      {translatedRelated.length > 0 && (
        <section className="border-t border-[var(--yh-line)] bg-white">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
            <SectionHeader title={ui('relatedTitle')} intro={ui('relatedIntro')} />
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {translatedRelated.map((style) => (
                <li key={style.slug}>
                  <RelatedStyleCard
                    style={style}
                    labels={{ featured: ui('featured'), experiences: ui('experiences'), tripOne: ui('tripOne'), explore: ui('explore') }}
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
            <h2 className="yh-brand text-[1.75rem] font-bold leading-tight sm:text-3xl">{ui('ctaTitle', { name: title })}</h2>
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
            <a href="#trips" className="yh-cta-secondary">{ui('browse')}</a>
          </div>
        </div>
      </section>
    </main>
  );
}
