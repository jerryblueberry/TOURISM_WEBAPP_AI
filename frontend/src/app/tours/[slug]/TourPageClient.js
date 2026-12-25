"use client";

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Image from '@/components/SiteImage';
import Link from 'next/link';
import StickyCtaBar from '@/components/StickyCtaBar';
import { useTranslatedContent } from '@/hooks/useTranslatedContent';
import { useTranslation } from '@/hooks/useTranslation';
import { useLanguage } from '@/app/contexts/LanguageContext';
import { getTranslatedTour } from '@/lib/translationHelpers/tour';
import { SITE_CONTACT } from '@/lib/siteContact';
import { mediaPath, photoAlt } from '@/lib/mediaPath';
import useScrollSpy from '@/app/components/yh/useScrollSpy';
import {
  has,
  list,
  SectionHeader,
  Panel,
  BulletList,
  Chips,
  Fact,
  SubLabel,
} from '@/app/components/yh/primitives';

const Footer = lazy(() => import('@/app/components/Footer'));

const text = (value) => (typeof value === 'string' ? value.trim() : '');
const items = (value) => list(value).map((item) => (typeof item === 'string' ? item.trim() : item?.name || item?.title || '')).filter(Boolean);

function filledStay(stay) {
  return Boolean(text(stay?.type) || text(stay?.name) || Number(stay?.rating) > 0 || items(stay?.amenities).length || text(stay?.description));
}

function filledService(service, keys) {
  if (!service) return false;
  if (service.included) return true;
  return keys.some((key) => (Array.isArray(service[key]) ? items(service[key]).length > 0 : has(service[key])));
}

function durationLabel(duration, ui) {
  const days = Number(duration?.days) || 0;
  const nights = Number(duration?.nights) || 0;
  if (!days && !nights) return '';
  return [days ? `${days} ${ui(days === 1 ? 'tour.hero.day' : 'tour.hero.days')}` : null, nights ? `${nights} ${ui(nights === 1 ? 'tour.hero.night' : 'tour.hero.nights')}` : null]
    .filter(Boolean)
    .join(' · ');
}

function galleryImages(tour, tourGallery) {
  const fromGallery = list(tourGallery?.images).map((image) => ({
    url: image.url || image,
    alt: image.alt || image.caption || tour.title,
    caption: image.caption || '',
  }));
  const fromTour = [...list(tour.images), ...list(tour.gallery)].map((image) => ({
    url: typeof image === 'string' ? image : image?.url,
    alt: image?.alt || tour.title,
    caption: image?.caption || '',
  }));
  const seen = new Set();
  return [...fromGallery, ...fromTour].filter((image) => {
    const url = typeof image.url === 'string' ? image.url : '';
    if (!url || seen.has(url) || url === tour.heroImage?.url) return false;
    seen.add(url);
    return true;
  });
}

function ItineraryList({ days, ui }) {
  const [open, setOpen] = useState(0);
  return (
    <ol className="divide-y divide-[var(--yh-line)] overflow-hidden rounded-xl border border-[var(--yh-line)] bg-white">
      {days.map((day, index) => {
        const expanded = open === index;
        const panelId = `tour-day-${day.day || index + 1}`;
        const meta = [text(day.accommodation) ? `${ui('tour.detail.overnight')}: ${day.accommodation}` : null].filter(Boolean);
        return (
          <li key={day.day || index}>
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={panelId}
              onClick={() => setOpen(expanded ? -1 : index)}
              className="grid w-full grid-cols-[auto_1fr_auto] items-start gap-x-3 px-4 py-3.5 text-left sm:grid-cols-[4.5rem_1fr_auto] sm:gap-x-5 sm:px-6 sm:py-4"
            >
              <span className="pt-0.5 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--yh-copper-deep)] sm:text-sm sm:normal-case sm:tracking-normal">
                {ui('tour.detail.day')} {day.day || index + 1}
              </span>
              <span className="min-w-0">
                <span className="block font-semibold leading-snug text-[var(--yh-ink)]">
                  {day.title || `${ui('tour.detail.day')} ${day.day || index + 1}`}
                </span>
                {meta.length > 0 && <span className="mt-1 block text-sm leading-5 text-[var(--yh-muted)]">{meta.join(' · ')}</span>}
              </span>
              <span aria-hidden="true" className="pt-0.5 text-xl leading-none text-[var(--yh-copper)]">
                {expanded ? '−' : '+'}
              </span>
            </button>
            {expanded && (
              <div id={panelId} className="px-4 pb-5 sm:px-6 sm:pl-[6.25rem]">
                {text(day.description) && <p className="text-[15px] leading-7 text-[var(--yh-ink-muted)]">{day.description}</p>}
                {items(day.activities).length > 0 && (
                  <div className="mt-3">
                    <SubLabel>{ui('tour.detail.activities')}</SubLabel>
                    <Chips items={items(day.activities)} />
                  </div>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default function TourPageClient({
  tour,
  travelStyles,
  relatedTours,
  relatedTrek,
  tourGallery,
}) {
  const { language } = useLanguage();
  const translatedTour = useTranslatedContent(tour, 'tour') || tour;
  const { t } = useTranslation();
  const display = translatedTour || tour;

  const related = useMemo(
    () => (relatedTours || []).map((item) => getTranslatedTour(item, language) || item),
    [relatedTours, language]
  );

  const ui = (key, params) => t(key, params);
  const typeKey = display.type ? `tour.types.${display.type}` : 'tour.types.tour';
  const typeLabel = ui(typeKey) === typeKey ? ui('tour.types.tour') : ui(typeKey);
  const difficultyKey = String(display.difficulty || '').toLowerCase();
  const translatedDifficulty = difficultyKey ? ui(`common.difficulty.${difficultyKey}`) : '';
  const difficulty =
    display.difficulty && display.difficulty !== 'N/A'
      ? translatedDifficulty && !translatedDifficulty.startsWith('common.')
        ? translatedDifficulty
        : display.difficulty
      : '';
  const duration = durationLabel(display.duration, ui);
  const price = Number(display.price?.amount) > 0 ? display.price : null;
  const highlights = items(display.highlights);
  const days = list(display.itinerary).filter((day) => text(day?.title) || text(day?.description) || items(day?.activities).length);
  const included = items(display.included);
  const excluded = items(display.excluded);
  const equipment = items(display.equipment);
  const bestTime = items(display.bestTime);
  const photos = galleryImages(display, tourGallery);
  const overview = text(display.longDescription) || text(display.description);
  const paragraphs = overview.split(/\n+/).map((part) => part.trim()).filter(Boolean);
  const storedGroup = display.content?.groupSize;
  const group =
    storedGroup && (Number(storedGroup.min) > 0 || Number(storedGroup.max) > 0)
      ? ui('tour.detail.people', {
          min: Number(storedGroup.min) || 1,
          max: Number(storedGroup.max) || Number(storedGroup.min) || 1,
        })
      : '';
  const ageMin = Number(display.ageRequirement?.min) || 0;
  const ageMax = Number(display.ageRequirement?.max) || 0;
  const age = ageMin > 0 || (ageMax > 0 && ageMax < 100) ? ui('tour.detail.ageRange', { min: ageMin || 0, max: ageMax || ageMin }) : '';
  const stay = display.accommodation || {};
  const transport = display.transportation || {};
  const guide = display.guide || {};
  const meals = display.meals || {};
  const booking = display.booking || {};
  const showStay = filledStay(stay) || filledService(transport, ['type', 'details']) || filledService(guide, ['type', 'language']) || filledService(meals, ['type', 'dietaryOptions']);
  const showPrepare = has(display.physicalRequirement) || bestTime.length > 0 || equipment.length > 0 || Boolean(age);
  const showBooking = Number(booking.advanceBooking) > 0 || text(booking.cancellationPolicy) || text(booking.refundPolicy) || text(booking.terms);
  const countryHref = display.countrySlug ? `/${display.countrySlug}` : null;
  const regionHref = display.countrySlug && display.regionSlug ? `/${display.countrySlug}/${display.regionSlug}` : null;
  const trekHref =
    relatedTrek?.slug && display.countrySlug && (relatedTrek.region?.slug || relatedTrek.regionSlug || display.regionSlug)
      ? `/${display.countrySlug}/${relatedTrek.region?.slug || relatedTrek.regionSlug || display.regionSlug}/${relatedTrek.slug}`
      : null;

  const facts = [
    duration ? [ui('tour.detail.duration'), duration, '#overview'] : null,
    difficulty ? [ui('tour.detail.difficulty'), difficulty, '#overview'] : null,
    display.destination || display.countryName ? [ui('tour.detail.destination'), display.destination || display.countryName, '#overview'] : null,
    price ? [ui('tour.detail.price'), `${price.currency || 'USD'} ${Number(price.amount).toLocaleString()}`, '#book-now'] : null,
  ].filter(Boolean);

  const blocks = [];
  const add = (id, label) => blocks.push({ id, label });
  add('overview', ui('tour.detail.overview'));
  if (days.length) add('itinerary', ui('tour.detail.itinerary'));
  if (included.length || excluded.length) add('included', ui('tour.detail.included'));
  if (showStay) add('stay', ui('tour.detail.stay'));
  if (showPrepare) add('prepare', ui('tour.detail.prepare'));
  if (showBooking) add('booking', ui('tour.detail.booking'));
  if (photos.length) add('gallery', ui('tour.detail.gallery'));
  if (related.length) add('related', ui('tour.detail.related'));
  const active = useScrollSpy(blocks.map((block) => block.id));
  const tabListRef = useRef(null);

  useEffect(() => {
    const list = tabListRef.current;
    const current = list?.querySelector('[aria-current="true"]');
    if (!list || !current) return;
    const left = current.offsetLeft - (list.clientWidth - current.clientWidth) / 2;
    list.scrollTo({ left: Math.max(0, left) });
  }, [active]);

  const pricePer =
    price?.pricePer === 'group'
      ? ui('tour.sidebar.perGroup')
      : price?.pricePer === 'package'
        ? ui('tour.sidebar.perPackage')
        : ui('tour.sidebar.perPerson');

  return (
    <>
      <section className="relative min-h-[76vh] w-full overflow-hidden bg-[var(--yh-slate)] sm:min-h-[80vh]">
        {display.heroImage?.url && (
          <div className="absolute inset-0 yh-hero-media">
            <Image
              src={mediaPath(display.heroImage.url)}
              alt={photoAlt(display.heroImage.alt, display.title)}
              fill
              className="object-cover object-center"
              priority
              sizes="100vw"
              quality={75}
            />
            <div className="yh-trek-hero-shade absolute inset-0" />
          </div>
        )}

        <div className="relative z-10 flex min-h-[76vh] w-full items-end sm:min-h-[80vh] sm:items-center">
          <div className="yh-hero-copy yh-trek-hero-copy mx-auto w-full max-w-5xl px-5 pb-16 pt-28 sm:px-8 sm:pb-20 md:px-10">
            <nav aria-label="Breadcrumb" className="mb-4 sm:mb-5">
              <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-white/90">
                <li>
                  <Link href="/" className="underline-offset-4 hover:underline">{ui('tour.hero.home')}</Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link href="/tours" className="underline-offset-4 hover:underline">{ui('tour.hero.tours')}</Link>
                </li>
                {display.countryName && countryHref && (
                  <>
                    <li aria-hidden="true">/</li>
                    <li>
                      <Link href={countryHref} className="underline-offset-4 hover:underline">{display.countryName}</Link>
                    </li>
                  </>
                )}
              </ol>
            </nav>

            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-white/80">{typeLabel}</p>
            <h1 className="yh-brand mb-4 max-w-4xl text-balance text-[clamp(2.15rem,6.4vw,5.25rem)] font-bold leading-[1.02] tracking-[-0.02em] text-white">
              {display.title}
            </h1>
            {(text(display.subtitle) || text(display.description)) && (
              <p className="mb-7 max-w-xl text-base leading-relaxed text-white sm:mb-8 sm:text-lg md:text-xl">
                {text(display.subtitle) || display.description}
              </p>
            )}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <a href="#book-now" className="yh-cta-primary">{ui('tour.detail.book')}</a>
              <a
                href={SITE_CONTACT.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="yh-cta-secondary bg-[rgb(11_18_32_/_0.28)]"
              >
                {ui('tour.detail.whatsapp')}
              </a>
            </div>
          </div>
        </div>
      </section>

      {facts.length > 0 && (
        <section className="border-b border-[var(--yh-line)] bg-white" aria-label={ui('tour.detail.facts')}>
          <ul className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-[var(--yh-line)] sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none sm:divide-y-0 sm:px-6 lg:px-8">
            {facts.map(([label, value, href]) => (
              <li key={label} className="min-w-0">
                <a href={href} className="block px-4 py-4 transition-colors hover:bg-[var(--yh-snow)] sm:px-6 sm:py-5">
                  <span className="block text-base font-semibold leading-snug tabular-nums text-[var(--yh-ink)] sm:text-2xl">{value}</span>
                  <span className="block truncate text-xs font-medium text-[var(--yh-muted)] sm:text-sm">{label}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <main className="bg-[var(--yh-snow)] pb-20 text-[var(--yh-ink)] md:pb-0">
        <nav aria-label={ui('tour.detail.onThisPage')} className="sticky top-0 z-30 border-b border-[var(--yh-line)] bg-white md:top-8">
          <ul
            ref={tabListRef}
            className="mx-auto flex max-w-7xl gap-1 overflow-x-auto overscroll-x-contain px-4 [scrollbar-width:none] sm:px-6 lg:px-8 [&::-webkit-scrollbar]:hidden"
          >
            {blocks.map((block) => (
              <li key={block.id} className="shrink-0">
                <a
                  href={`#${block.id}`}
                  aria-current={active === block.id ? 'true' : undefined}
                  className={`block border-b-2 px-3 py-3.5 text-sm font-medium transition-colors ${
                    active === block.id ? 'border-[var(--yh-copper)] text-[var(--yh-ink)]' : 'border-transparent text-[var(--yh-muted)] hover:text-[var(--yh-ink)]'
                  }`}
                >
                  {block.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <section id="overview" className="scroll-mt-14 md:scroll-mt-24">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-14 lg:px-8">
            <div className="lg:col-span-8">
              <SectionHeader title={ui('tour.detail.overview')} className="!mb-6 !max-w-none" />
              {paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 40)} className="mt-4 text-base leading-8 text-[var(--yh-ink-muted)] first:mt-0 sm:text-[17px]">
                  {paragraph}
                </p>
              ))}
              {highlights.length > 0 && (
                <div className="mt-8 border-t border-[var(--yh-line)] pt-8">
                  <h3 className="yh-brand mb-4 text-lg font-bold text-[var(--yh-ink)]">{ui('tour.detail.highlights')}</h3>
                  <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
                    {highlights.map((item) => (
                      <li key={item} className="relative pl-5 text-[15px] leading-6 text-[var(--yh-ink)] before:absolute before:left-0 before:top-[0.6em] before:h-1.5 before:w-1.5 before:rounded-full before:bg-[var(--yh-copper)]">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {(travelStyles || []).length > 0 && (
                <div className="mt-8">
                  <SubLabel>{ui('tour.detail.styles')}</SubLabel>
                  <ul className="flex flex-wrap gap-2">
                    {travelStyles.map((style) => (
                      <li key={style.slug}>
                        <Link href={`/styles/${style.slug}`} className="inline-flex rounded-full border border-[var(--yh-line)] bg-white px-3 py-1 text-sm text-[var(--yh-ink)] hover:border-[var(--yh-copper)]">
                          {style.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <aside className="lg:col-span-4">
              <div className="space-y-5 lg:sticky lg:top-32">
                <div id="book-now" className="rounded-xl border border-[var(--yh-line)] bg-white p-5 sm:p-6">
                  <h2 className="yh-brand text-xl font-bold text-[var(--yh-ink)]">{ui('tour.sidebar.bookThisTour')}</h2>
                  <p className="mt-2 text-sm leading-6 text-[var(--yh-muted)]">{ui('tour.sidebar.startAdventure')}</p>
                  {price && (
                    <p className="mt-4 text-sm text-[var(--yh-muted)]">
                      {ui('tour.detail.price')}{' '}
                      <span className="text-2xl font-semibold text-[var(--yh-ink)]">
                        {price.currency || 'USD'} {Number(price.amount).toLocaleString()}
                      </span>{' '}
                      {pricePer}
                      {Number(price.discount) > 0 && (
                        <span className="mt-1 block text-[var(--yh-copper-deep)]">{ui('tour.detail.discount', { percent: price.discount })}</span>
                      )}
                    </p>
                  )}
                  <div className="mt-5 flex flex-col gap-3">
                    <Link href="/contact" className="yh-cta-primary w-full">{ui('tour.detail.book')}</Link>
                    <a href={SITE_CONTACT.whatsappHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] px-4 py-3 text-sm font-semibold text-[var(--yh-ink)]">
                      {ui('tour.sidebar.whatsappInquiry')}
                    </a>
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--yh-line)] bg-white p-5 sm:p-6">
                  <h3 className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper-deep)]">{ui('tour.detail.atAGlance')}</h3>
                  <dl>
                    {duration && <Fact label={ui('tour.detail.duration')}>{duration}</Fact>}
                    {difficulty && <Fact label={ui('tour.detail.difficulty')}>{difficulty}</Fact>}
                    {group && <Fact label={ui('tour.detail.group')}>{group}</Fact>}
                    {age && <Fact label={ui('tour.detail.age')}>{age}</Fact>}
                    {bestTime.length > 0 && <Fact label={ui('tour.detail.bestTime')}>{bestTime.join(', ')}</Fact>}
                    {display.countryName && countryHref && (
                      <Fact label={ui('tour.detail.country')}>
                        <Link href={countryHref} className="underline-offset-4 hover:underline">{display.countryName}</Link>
                      </Fact>
                    )}
                    {display.regionName && regionHref && (
                      <Fact label={ui('tour.detail.region')}>
                        <Link href={regionHref} className="underline-offset-4 hover:underline">{display.regionName}</Link>
                      </Fact>
                    )}
                    {relatedTrek?.title && trekHref && (
                      <Fact label={ui('tour.detail.trek')}>
                        <Link href={trekHref} className="underline-offset-4 hover:underline">{relatedTrek.title}</Link>
                      </Fact>
                    )}
                  </dl>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {days.length > 0 && (
          <section id="itinerary" className="scroll-mt-14 border-y border-[var(--yh-line)] bg-white md:scroll-mt-24">
            <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
              <SectionHeader title={ui('tour.detail.itinerary')} />
              <ItineraryList days={days} ui={ui} />
            </div>
          </section>
        )}

        {(included.length > 0 || excluded.length > 0) && (
          <section id="included" className="scroll-mt-14 md:scroll-mt-24">
            <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
              <SectionHeader title={ui('tour.detail.included')} />
              <div className="grid gap-5 md:grid-cols-2">
                {included.length > 0 && (
                  <Panel title={ui('tour.detail.includedTitle')}>
                    <BulletList items={included} className="!text-sm" />
                  </Panel>
                )}
                {excluded.length > 0 && (
                  <Panel title={ui('tour.detail.excludedTitle')}>
                    <BulletList items={excluded} className="!text-sm" />
                  </Panel>
                )}
              </div>
            </div>
          </section>
        )}

        {showStay && (
          <section id="stay" className="scroll-mt-14 border-y border-[var(--yh-line)] bg-white md:scroll-mt-24">
            <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
              <SectionHeader title={ui('tour.detail.stay')} />
              <div className="grid gap-5 md:grid-cols-2">
                {filledStay(stay) && (
                  <Panel title={ui('tour.detail.accommodation')}>
                    <dl>
                      {text(stay.type) && <Fact label={ui('tour.detail.kind')}>{stay.type}</Fact>}
                      {text(stay.name) && <Fact label={ui('tour.detail.accommodation')}>{stay.name}</Fact>}
                      {Number(stay.rating) > 0 && <Fact label={ui('tour.detail.rating')}>{stay.rating}</Fact>}
                    </dl>
                    {text(stay.description) && <p className="mt-3 text-sm leading-6 text-[var(--yh-ink-muted)]">{stay.description}</p>}
                    {items(stay.amenities).length > 0 && (
                      <div className="mt-4">
                        <SubLabel>{ui('tour.detail.amenities')}</SubLabel>
                        <Chips items={items(stay.amenities)} />
                      </div>
                    )}
                  </Panel>
                )}
                {filledService(transport, ['type', 'details']) && (
                  <Panel title={ui('tour.detail.transport')}>
                    {transport.included && <Fact label={ui('tour.detail.transport')}>{ui('tour.detail.includedYes')}</Fact>}
                    {text(transport.type) && <Fact label={ui('tour.detail.kind')}>{transport.type}</Fact>}
                    {text(transport.details) && <p className="mt-3 text-sm leading-6 text-[var(--yh-ink-muted)]">{transport.details}</p>}
                  </Panel>
                )}
                {filledService(guide, ['type', 'language']) && (
                  <Panel title={ui('tour.detail.guide')}>
                    {guide.included && <Fact label={ui('tour.detail.guide')}>{ui('tour.detail.includedYes')}</Fact>}
                    {text(guide.type) && <Fact label={ui('tour.detail.kind')}>{guide.type}</Fact>}
                    {items(guide.language).length > 0 && (
                      <div className="mt-4">
                        <SubLabel>{ui('tour.detail.languages')}</SubLabel>
                        <Chips items={items(guide.language)} />
                      </div>
                    )}
                  </Panel>
                )}
                {filledService(meals, ['type', 'dietaryOptions']) && (
                  <Panel title={ui('tour.detail.meals')}>
                    {meals.included && <Fact label={ui('tour.detail.meals')}>{ui('tour.detail.includedYes')}</Fact>}
                    {text(meals.type) && <Fact label={ui('tour.detail.kind')}>{meals.type}</Fact>}
                    {items(meals.dietaryOptions).length > 0 && (
                      <div className="mt-4">
                        <SubLabel>{ui('tour.detail.diet')}</SubLabel>
                        <Chips items={items(meals.dietaryOptions)} />
                      </div>
                    )}
                  </Panel>
                )}
              </div>
            </div>
          </section>
        )}

        {showPrepare && (
          <section id="prepare" className="scroll-mt-14 md:scroll-mt-24">
            <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
              <SectionHeader title={ui('tour.detail.prepare')} />
              <dl className="mb-8 grid gap-x-10 sm:grid-cols-2">
                {age && <Fact label={ui('tour.detail.age')}>{age}</Fact>}
                {bestTime.length > 0 && <Fact label={ui('tour.detail.bestTime')}>{bestTime.join(', ')}</Fact>}
              </dl>
              {text(display.physicalRequirement) && (
                <p className="mb-6 max-w-3xl text-[15px] leading-7 text-[var(--yh-ink-muted)]">{display.physicalRequirement}</p>
              )}
              {equipment.length > 0 && (
                <Panel title={ui('tour.detail.bring')}>
                  <BulletList items={equipment} className="!text-sm" />
                </Panel>
              )}
            </div>
          </section>
        )}

        {showBooking && (
          <section id="booking" className="scroll-mt-14 border-y border-[var(--yh-line)] bg-white md:scroll-mt-24">
            <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
              <SectionHeader title={ui('tour.detail.booking')} />
              {Number(booking.advanceBooking) > 0 && (
                <p className="mb-6 text-[15px] text-[var(--yh-ink)]">{ui('tour.detail.advance', { days: booking.advanceBooking })}</p>
              )}
              <div className="grid gap-5 md:grid-cols-2">
                {text(booking.cancellationPolicy) && (
                  <Panel title={ui('tour.detail.cancellation')}>
                    <p className="text-sm leading-6 text-[var(--yh-ink-muted)]">{booking.cancellationPolicy}</p>
                  </Panel>
                )}
                {text(booking.refundPolicy) && (
                  <Panel title={ui('tour.detail.refund')}>
                    <p className="text-sm leading-6 text-[var(--yh-ink-muted)]">{booking.refundPolicy}</p>
                  </Panel>
                )}
              </div>
              {text(booking.terms) && (
                <div className="mt-6 rounded-xl border border-[var(--yh-line)] border-l-[3px] border-l-[var(--yh-copper)] bg-white p-5">
                  <SubLabel>{ui('tour.detail.terms')}</SubLabel>
                  <p className="text-[15px] leading-7 text-[var(--yh-ink-muted)]">{booking.terms}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {photos.length > 0 && (
          <section id="gallery" className="scroll-mt-14 md:scroll-mt-24">
            <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
              <SectionHeader title={ui('tour.detail.gallery')} />
              <ul className={`grid gap-4 ${photos.length === 1 ? 'max-w-3xl' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
                {photos.map((image) => (
                  <li key={image.url} className="overflow-hidden rounded-xl border border-[var(--yh-line)] bg-white">
                    <div className="relative aspect-[4/3] bg-[var(--yh-mist)]">
                      <Image
                        src={mediaPath(image.url)}
                        alt={photoAlt(image.alt, display.title)}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover"
                        loading="lazy"
                      />
                    </div>
                    {image.caption && <p className="px-4 py-3 text-sm text-[var(--yh-muted)]">{image.caption}</p>}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {related.length > 0 && (
          <section id="related" className="scroll-mt-14 border-t border-[var(--yh-line)] bg-white md:scroll-mt-24">
            <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
              <SectionHeader title={ui('tour.detail.related')} intro={ui('tour.detail.relatedIntro')} />
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((item) => (
                  <li key={item._id || item.slug}>
                    <Link
                      href={`/tours/${item.slug}`}
                      className="group flex h-full flex-col overflow-hidden rounded-xl border border-[var(--yh-line)] bg-white transition-colors hover:border-[var(--yh-copper)]"
                    >
                      <div className="relative aspect-[16/10] bg-[var(--yh-mist)]">
                        {item.heroImage?.url && (
                          <Image
                            src={mediaPath(item.heroImage.url)}
                            alt={photoAlt(item.heroImage.alt, item.title)}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
                            loading="lazy"
                          />
                        )}
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="text-lg font-semibold leading-snug text-[var(--yh-ink)] group-hover:text-[var(--yh-copper-deep)]">{item.title}</h3>
                        <p className="mt-1.5 text-sm text-[var(--yh-muted)]">
                          {[item.destination || item.countryName, durationLabel(item.duration, ui)].filter(Boolean).join(' · ')}
                        </p>
                        {item.description && <p className="mt-3 line-clamp-2 text-[15px] leading-6 text-[var(--yh-muted)]">{item.description}</p>}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <section className="bg-[var(--yh-slate)] text-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-14 sm:px-6 sm:py-16 md:flex-row md:items-center md:justify-between lg:px-8">
            <div className="max-w-xl">
              <h2 className="yh-brand text-[1.75rem] font-bold leading-tight sm:text-3xl">{ui('tour.detail.ctaTitle', { tour: display.title })}</h2>
              <p className="mt-3 text-base leading-7 text-[var(--yh-mist)]">{ui('tour.detail.ctaBody')}</p>
              <p className="mt-4 text-sm text-[var(--yh-mist-deep)]">
                {ui('tour.detail.ctaCall')}:{' '}
                <a href={SITE_CONTACT.phoneHref} className="font-semibold text-white underline underline-offset-4">
                  {SITE_CONTACT.phone}
                </a>
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <a href="#book-now" className="yh-cta-primary">{ui('tour.detail.book')}</a>
              <Link href="/tours" className="yh-cta-secondary">{ui('tour.detail.browse')}</Link>
            </div>
          </div>
        </section>
      </main>

      <StickyCtaBar
        whatsappNumber="9779851087925"
        inquiryLabel={ui('tour.detail.book')}
        onInquiryClick={() => document.getElementById('book-now')?.scrollIntoView({ behavior: 'smooth' })}
      />
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </>
  );
}
