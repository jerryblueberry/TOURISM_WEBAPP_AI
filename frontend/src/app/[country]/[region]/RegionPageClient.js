"use client";
import React, { useMemo, useState, useEffect, lazy, Suspense } from 'react';
import Link from 'next/link';
import StructuredData from '@/app/components/StructuredData';
import { generateCollectionPageSchema } from '@/lib/seo';
import { useTranslatedContent } from '@/hooks/useTranslatedContent';
import { useTranslation } from '@/hooks/useTranslation';
import { getTranslatedTrek } from '@/lib/translationHelpers/trek';
import { getTranslatedTour } from '@/lib/translationHelpers/tour';
import { useLanguage } from '@/app/contexts/LanguageContext';
import {
  has,
  list,
  itemText,
  SectionHeader,
  Panel,
  BulletList,
  Chips,
  Fact,
  SubLabel,
  CardSkeleton,
  TrekCard,
} from '@/app/components/yh/primitives';
import useScrollSpy from '@/app/components/yh/useScrollSpy';
import { normalizeTrekMedia } from '@tourism/shared';
import { formatMonthRanges, camelKey } from './regionUtils';

// Heavy, below-the-fold components load lazily to keep first paint fast
const TrekMedia = lazy(() => import('@/app/components/TrekMedia'));
const Footer = lazy(() => import('@/app/components/Footer'));

const PHONE = '+977 9851134724';
const SEASON_KEYS = ['spring', 'summer', 'autumn', 'winter'];

/* -------------------------------------------------------------------------- */
/* Helpers (module level so they never remount or recreate on re-render)       */
/* -------------------------------------------------------------------------- */

/** True when an object (or nested object) holds at least one real value. */
function objHas(o) {
  if (!o || typeof o !== 'object') return false;
  return Object.values(o).some((v) => {
    if (Array.isArray(v)) return v.length > 0;
    if (v && typeof v === 'object') return objHas(v);
    return has(v) && v !== false;
  });
}

/** A labelled group of short items; renders nothing when empty. */
function Group({ label, items }) {
  const values = list(items).map(itemText).filter(Boolean);
  if (values.length === 0) return null;
  return (
    <div className="mt-5 first:mt-0 [h3+&]:mt-0">
      <SubLabel>{label}</SubLabel>
      <Chips items={values} />
    </div>
  );
}

function Paragraph({ children, className = '' }) {
  return <p className={`text-[15px] leading-7 text-[var(--yh-ink-muted)] sm:text-base sm:leading-8 ${className}`}>{children}</p>;
}

function SubTitle({ children }) {
  return <h3 className="yh-brand mb-4 text-xl font-bold text-[var(--yh-ink)]">{children}</h3>;
}

function PillTag({ children, tone = 'plain' }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        tone === 'good'
          ? 'bg-[var(--yh-copper-soft)] text-[var(--yh-copper-deep)]'
          : 'bg-[var(--yh-mist)] text-[var(--yh-ink-muted)]'
      }`}
    >
      {children}
    </span>
  );
}

// Structured data for the trek collection (rendered once secondary data has streamed in)
function RegionStructuredDataLoader({ region, treks, resolvedParams }) {
  if (!Array.isArray(treks) || treks.length === 0) return null;
  const base = `/${resolvedParams.country}/${resolvedParams.region}`;
  return (
    <StructuredData
      data={[
        generateCollectionPageSchema({
          name: `${region.name} Trekking Packages`,
          description: `Treks in ${region.name}: routes, permits and best months.`,
          url: base,
          items: treks.slice(0, 20).map((trek) => ({
            type: 'TouristTrip',
            name: trek.title,
            url: `${base}/${trek.slug}`,
          })),
        }),
      ]}
    />
  );
}

/* -------------------------------------------------------------------------- */

export default function RegionPageClient({
  region,
  country,
  resolvedParams,
  secondaryDataPromise,
}) {
  const { language } = useLanguage();
  const r = useTranslatedContent(region, 'region');
  const translatedCountry = useTranslatedContent(country, 'country');
  const { t } = useTranslation();
  const ui = (key, params) => t(`region.ui.${key}`, params);
  const locale = language === 'fr' ? 'fr-FR' : 'en-US';
  const fmt = (n) => (n === undefined || n === null || n === '' || isNaN(Number(n)) ? n : Number(n).toLocaleString(locale));

  // Stream secondary data (treks, tours, gallery) after first paint
  const [secondary, setSecondary] = useState({ treks: null, tours: [], regionGallery: undefined });
  useEffect(() => {
    if (!secondaryDataPromise) return undefined;
    let cancelled = false;
    Promise.resolve(secondaryDataPromise)
      .then((data) => {
        if (!cancelled && data) setSecondary((prev) => ({ ...prev, ...data }));
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('Error loading region data:', err);
          setSecondary((prev) => ({ ...prev, treks: prev.treks || [] }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [secondaryDataPromise]);

  const treksLoading = secondary.treks === null;
  // Do not reserve space for a trek list on regions the server already knows have none
  const expectTreks = Number(region?.trekCount ?? region?.stats?.totalTreks ?? 1) > 0;
  const treks = useMemo(
    () => (Array.isArray(secondary.treks) ? secondary.treks.map((tr) => getTranslatedTrek(tr, language) || tr) : []),
    [secondary.treks, language]
  );
  const tours = useMemo(() => list(secondary.tours).map((tour) => getTranslatedTour(tour, language)), [secondary.tours, language]);

  const countrySlug = resolvedParams.country;
  const regionSlug = r.slug || resolvedParams.region;
  const countryName = translatedCountry?.name || countrySlug;

  /* ----------------------------- Derived values ---------------------------- */

  const content = r.content || {};
  const trekking = r.trekking || {};
  const weather = r.weather || {};
  const culture = r.culture || {};
  const nature = r.naturalFeatures || {};
  const wildlife = r.wildlife || {};
  const flora = r.flora || {};
  const topography = r.topography || {};
  const flow = r.touristFlow || {};
  const stay = r.accommodation || {};
  const facilities = r.facilities || {};
  const travelTime = r.travelTime || {};
  const links = r.externalLinks || {};
  const activities = r.activities || {};

  // Enum values (difficulty, road access, ...) -> readable, translated label
  const enumLabel = (value) => {
    if (!has(value)) return '';
    const label = t(`region.ui.values.${camelKey(value)}`);
    return !label || label.startsWith('region.ui.values.') ? String(value) : label;
  };

  const bestMonths = list(r.bestMonths);
  const seasons = list(r.seasons);
  const attractions = list(r.attractions).filter((a) => a?.name);
  const communities = list(r.communities).filter((c) => c?.name);
  const accessPoints = list(r.accessPoints).filter((a) => a?.name);
  const permits = list(trekking.permits).map(itemText).filter(Boolean);
  const highlights = list(content.highlights);
  const tips = list(content.tips);

  const minAlt = r.altitude?.min;
  const maxAlt = r.altitude?.max;
  const altitudeValue = has(maxAlt)
    ? has(minAlt) && Number(minAlt) !== Number(maxAlt)
      ? `${fmt(minAlt)}–${fmt(maxAlt)} m`
      : `${fmt(maxAlt)} m`
    : null;

  const guideState = trekking.guides?.required
    ? ui('required')
    : trekking.guides?.recommended
      ? ui('recommended')
      : ui('optional');
  const hasGuides = !!(trekking.guides?.required || trekking.guides?.recommended || has(trekking.guides?.availability));

  const seasonTemps = SEASON_KEYS.map((key) => [key, weather.temperature?.[key]]).filter(
    ([, v]) => v && (has(v.min) || has(v.max))
  );
  const temperatureText = (v) => {
    if (has(v.min) && has(v.max)) return `${v.min}° ${ui('to')} ${v.max}°C`;
    return `${has(v.max) ? v.max : v.min}°C`;
  };

  const priceTiers = [
    ['budget', stay.priceRange?.budget],
    ['midRange', stay.priceRange?.midRange],
    ['luxury', stay.priceRange?.luxury],
  ].filter(([, v]) => v && (Number(v.min) > 0 || Number(v.max) > 0));

  const gallery = secondary.regionGallery;
  const galleryImages = useMemo(() => {
    if (Array.isArray(gallery?.images) && gallery.images.length > 0) return gallery.images;
    return list(region?.gallery);
  }, [gallery, region]);
  const photoSettings = useMemo(
    () => normalizeTrekMedia('photos', region?.mediaDisplay?.photos, gallery?.settings),
    [gallery, region]
  );

  const overviewText = content.overview || r.description || r.shortDescription;
  const storyBlocks = [
    ['history', content.history],
    ['land', content.geography],
  ].filter(([, text]) => has(text));

  const facts = [
    [ui('country'), translatedCountry?.name && (
      <Link href={`/${countrySlug}`} className="underline decoration-[var(--yh-line)] underline-offset-4 hover:decoration-[var(--yh-copper)]">
        {countryName}
      </Link>
    )],
    [ui('altitude'), altitudeValue],
    [ui('average'), has(r.altitude?.average) ? `${fmt(r.altitude.average)} m` : null],
    [ui('area'), has(r.area) && Number(r.area) > 0 ? `${fmt(r.area)} km²` : null],
    [ui('bestTime'), bestMonths.length > 0 ? formatMonthRanges(bestMonths, locale) : null],
    [ui('difficulty'), has(trekking.difficulty) ? enumLabel(trekking.difficulty) : null],
    [ui('accessibility'), has(r.accessibility) ? enumLabel(r.accessibility) : null],
    [ui('roadAccess'), has(r.roadAccess) ? enumLabel(r.roadAccess) : null],
    [ui('crowds'), has(flow.crowdLevel) ? enumLabel(flow.crowdLevel) : null],
  ].filter(([, value]) => has(value));

  const linkItems = [
    ['officialSite', links.officialWebsite],
    ['maps', links.maps],
    ['photos', links.photos],
    ['weather', links.weather],
    ['wikipedia', links.wikipedia],
  ].filter(([, href]) => has(href));

  const hasAside = facts.length > 0 || linkItems.length > 0;

  /* -------------------------------- Sections ------------------------------- */

  const blocks = [];
  const add = (id, label, render) => blocks.push({ id, label, render });

  // Overview + facts
  add('overview', ui('nav.overview'), () => (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
      <div className={hasAside ? 'lg:col-span-8' : 'lg:col-span-12'}>
        <SectionHeader title={ui('about', { region: r.name })} className="!mb-6 !max-w-none" />
        {has(overviewText) && (
          <p className="text-base leading-8 text-[var(--yh-ink-muted)] sm:text-[17px]">{overviewText}</p>
        )}

        {highlights.length > 0 && (
          <div className="mt-8 border-t border-[var(--yh-line)] pt-8">
            <SubLabel>{ui('highlights')}</SubLabel>
            <ul className="mt-3 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {highlights.map((h, i) => (
                <li
                  key={`${i}-${String(h).slice(0, 20)}`}
                  className="relative pl-5 text-[15px] leading-6 text-[var(--yh-ink)] before:absolute before:left-0 before:top-[0.6em] before:h-1.5 before:w-1.5 before:rounded-full before:bg-[var(--yh-copper)]"
                >
                  {h}
                </li>
              ))}
            </ul>
          </div>
        )}

        {storyBlocks.length > 0 && (
          <div className="mt-12 grid gap-x-10 gap-y-8 border-t border-[var(--yh-line)] pt-10 md:grid-cols-2">
            {storyBlocks.map(([key, text]) => (
              <div key={key}>
                <h3 className="yh-brand mb-2 text-lg font-bold text-[var(--yh-ink)]">{ui(key)}</h3>
                <p className="text-[15px] leading-7 text-[var(--yh-ink-muted)]">{text}</p>
              </div>
            ))}
          </div>
        )}

        {tips.length > 0 && (
          <div className="mt-10 rounded-xl border border-[var(--yh-line)] border-l-[3px] border-l-[var(--yh-copper)] bg-white p-5 sm:p-6">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper-deep)]">
              {ui('tips')}
            </h3>
            <BulletList items={tips} className="!text-[15px] !leading-7 text-[var(--yh-ink-muted)]" />
          </div>
        )}
      </div>

      {hasAside && (
        <aside className="lg:col-span-4">
          <div className="space-y-6 lg:sticky lg:top-32">
            {facts.length > 0 && (
              <div className="rounded-xl border border-[var(--yh-line)] bg-white p-5 sm:p-6">
                <h3 className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper-deep)]">
                  {ui('atAGlance')}
                </h3>
                <dl>
                  {facts.map(([label, value]) => (
                    <Fact key={label} label={label}>
                      {value}
                    </Fact>
                  ))}
                </dl>
              </div>
            )}

            {linkItems.length > 0 && (
              <div className="rounded-xl border border-[var(--yh-line)] bg-white p-5 sm:p-6">
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper-deep)]">
                  {ui('links')}
                </h3>
                <ul className="space-y-2 text-sm">
                  {linkItems.map(([key, href]) => (
                    <li key={key}>
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-[var(--yh-ink)] underline decoration-[var(--yh-line)] underline-offset-4 hover:decoration-[var(--yh-copper)]"
                      >
                        {ui(key)}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  ));

  // Treks in this region (primary conversion path, so it comes right after the overview)
  if ((treksLoading && expectTreks) || treks.length > 0) {
    add('treks', ui('nav.treks'), () => (
      <>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
          <SectionHeader className="!mb-0" title={ui('treksTitle', { region: r.name })} intro={ui('treksIntro')} />
          <Link
            href={`/${countrySlug}/treks`}
            className="text-sm font-semibold text-[var(--yh-copper-deep)] underline underline-offset-4"
          >
            {ui('allTreks', { country: countryName })}
          </Link>
        </div>
        {treksLoading ? (
          <CardSkeleton />
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {treks.map((tr, i) => (
              <li key={tr._id || tr.slug || i}>
                <TrekCard
                  trek={tr}
                  href={`/${countrySlug}/${regionSlug}/${tr.slug}`}
                  daysLabel={ui('days')}
                  fromLabel={ui('from')}
                />
              </li>
            ))}
          </ul>
        )}
      </>
    ));
  }

  // Tours linked to this region in the admin; each card opens the tour page with its photos
  if (tours.length > 0) {
    add('tours', ui('nav.tours'), () => (
      <>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
          <SectionHeader className="!mb-0" title={ui('toursTitle', { region: r.name })} intro={ui('toursIntro')} />
          <Link href="/tours" className="text-sm font-semibold text-[var(--yh-copper-deep)] underline underline-offset-4">
            {ui('allTours')}
          </Link>
        </div>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {tours.map((tour) => (
            <li key={tour._id || tour.slug}>
              <TrekCard
                trek={tour}
                href={`/tours/${tour.slug}`}
                daysLabel={ui(Number(tour.duration) === 1 ? 'day' : 'days')}
                fromLabel={ui('from')}
              />
            </li>
          ))}
        </ul>
      </>
    ));
  }

  // Places to visit
  if (attractions.length > 0) {
    add('places', ui('nav.places'), () => (
      <>
        <SectionHeader title={ui('placesTitle')} intro={ui('placesIntro')} />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {attractions.map((a, i) => (
            <li
              key={`${i}-${a.name}`}
              className="flex flex-col rounded-xl border border-[var(--yh-line)] bg-white p-5 [.tone-white_&]:bg-[var(--yh-snow)] sm:p-6"
            >
              {a.type && (
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--yh-copper-deep)]">{a.type}</p>
              )}
              <h3 className="text-lg font-semibold leading-snug text-[var(--yh-ink)]">{a.name}</h3>
              {a.description && <p className="mt-3 text-[15px] leading-6 text-[var(--yh-ink-muted)]">{a.description}</p>}
            </li>
          ))}
        </ul>
      </>
    ));
  }

  // Trekking and activities
  const activityGroups = ['trekking', 'climbing', 'cultural', 'adventure', 'relaxation']
    .map((key) => [key, list(activities[key])])
    .filter(([, items]) => items.length > 0);
  const hasTrekking =
    has(trekking.difficulty) || has(trekking.trailConditions) || list(trekking.terrainTypes).length > 0 ||
    hasGuides || permits.length > 0 || has(trekking.safety?.level) || list(trekking.safety?.risks).length > 0 ||
    list(trekking.safety?.precautions).length > 0 || activityGroups.length > 0 || has(content.activities);
  if (hasTrekking) {
    add('trekking', ui('nav.trekking'), () => (
      <>
        <SectionHeader title={ui('trekkingTitle')} intro={ui('trekkingIntro')} />

        <div className="grid gap-5 md:grid-cols-2">
          {(has(trekking.difficulty) || has(trekking.trailConditions) || list(trekking.terrainTypes).length > 0) && (
            <Panel title={ui('difficulty')}>
              {has(trekking.difficulty) && (
                <p className="text-xl font-semibold text-[var(--yh-ink)]">{enumLabel(trekking.difficulty)}</p>
              )}
              {has(trekking.trailConditions) && (
                <div className={has(trekking.difficulty) ? 'mt-4' : ''}>
                  <SubLabel>{ui('trailConditions')}</SubLabel>
                  <p className="text-sm leading-6 text-[var(--yh-ink-muted)]">{trekking.trailConditions}</p>
                </div>
              )}
              <Group label={ui('terrain')} items={trekking.terrainTypes} />
            </Panel>
          )}

          {hasGuides && (
            <Panel title={ui('guides')}>
              <p className="text-xl font-semibold text-[var(--yh-ink)]">{guideState}</p>
              {has(trekking.guides?.availability) && (
                <p className="mt-2 text-sm leading-6 text-[var(--yh-ink-muted)]">{trekking.guides.availability}</p>
              )}
            </Panel>
          )}

          {permits.length > 0 && (
            <Panel title={ui('permits')}>
              <BulletList items={permits} className="!text-sm" />
            </Panel>
          )}

          {(has(trekking.safety?.level) || list(trekking.safety?.risks).length > 0 || list(trekking.safety?.precautions).length > 0) && (
            <Panel title={ui('safety')}>
              {has(trekking.safety?.level) && (
                <p className="text-xl font-semibold text-[var(--yh-ink)]">{enumLabel(trekking.safety.level)}</p>
              )}
              <div className={has(trekking.safety?.level) ? 'mt-4' : ''}>
                <Group label={ui('risks')} items={trekking.safety?.risks} />
                <Group label={ui('precautions')} items={trekking.safety?.precautions} />
              </div>
            </Panel>
          )}
        </div>

        {(activityGroups.length > 0 || has(content.activities)) && (
          <div className="mt-12">
            <SubTitle>{ui('things')}</SubTitle>
            {has(content.activities) && <Paragraph className="mb-6 max-w-3xl">{content.activities}</Paragraph>}
            {activityGroups.length > 0 && (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {activityGroups.map(([key, items]) => (
                  <Panel key={key} title={ui(`act.${key}`)}>
                    <BulletList items={items.map(itemText)} className="!text-sm" />
                  </Panel>
                ))}
              </div>
            )}
          </div>
        )}
      </>
    ));
  }

  // Climate and seasons
  const hasClimate =
    has(r.climate) || bestMonths.length > 0 || seasons.length > 0 || seasonTemps.length > 0 ||
    objHas(weather.rainfall) || objHas(weather.snowfall) || has(weather.windPatterns) || objHas(flow);
  if (hasClimate) {
    add('climate', ui('nav.climate'), () => (
      <>
        <SectionHeader title={ui('climateTitle')} intro={ui('climateIntro')} />

        {(has(r.climate) || bestMonths.length > 0) && (
          <div className="grid gap-8 lg:grid-cols-12">
            {has(r.climate) && (
              <div className="lg:col-span-7">
                <Paragraph>{r.climate}</Paragraph>
              </div>
            )}
            {bestMonths.length > 0 && (
              <div className={has(r.climate) ? 'lg:col-span-5' : 'lg:col-span-12'}>
                <SubLabel>{ui('bestMonths')}</SubLabel>
                <Chips items={bestMonths} />
              </div>
            )}
          </div>
        )}

        {seasons.length > 0 && (
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {seasons.map((s, i) => {
              const good = s.suitability === 'excellent' || s.suitability === 'good';
              return (
                <li
                  key={`${i}-${s.name}`}
                  className={`flex flex-col rounded-xl border border-[var(--yh-line)] border-t-[3px] bg-white p-5 [.tone-white_&]:bg-[var(--yh-snow)] ${
                    s.suitability === 'excellent' ? 'border-t-[var(--yh-copper)]' : 'border-t-[var(--yh-mist-deep)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="yh-brand text-lg font-bold text-[var(--yh-ink)]">{s.name}</h3>
                    {has(s.suitability) && <PillTag tone={good ? 'good' : 'plain'}>{enumLabel(s.suitability)}</PillTag>}
                  </div>
                  {has(s.months) && (
                    <p className="mt-1 text-sm text-[var(--yh-muted)]">
                      {Array.isArray(s.months) ? formatMonthRanges(s.months, locale) : s.months}
                    </p>
                  )}
                  {has(s.conditions) && (
                    <p className="mt-3 text-sm leading-6 text-[var(--yh-ink-muted)]">{s.conditions}</p>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {seasonTemps.length > 0 && (
          <div className="mt-12">
            <SubTitle>{ui('temperature')}</SubTitle>
            <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[var(--yh-line)] bg-[var(--yh-line)] lg:grid-cols-4">
              {seasonTemps.map(([key, v]) => (
                <li key={key} className="bg-white px-5 py-4 [.tone-white_&]:bg-[var(--yh-snow)]">
                  <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--yh-muted)]">
                    {ui(`seasonNames.${key}`)}
                  </span>
                  <span className="mt-1 block text-lg font-semibold tabular-nums text-[var(--yh-ink)] sm:text-xl">
                    {temperatureText(v)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {(objHas(weather.rainfall) || objHas(weather.snowfall) || has(weather.windPatterns) || objHas(flow)) && (
          <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {(objHas(weather.rainfall) || objHas(weather.snowfall)) && (
              <Panel title={ui('rainfall')}>
                <dl>
                  {has(weather.rainfall?.annual) && <Fact label={ui('annual')}>{weather.rainfall.annual}</Fact>}
                  {has(weather.rainfall?.monsoon) && <Fact label={ui('monsoon')}>{weather.rainfall.monsoon}</Fact>}
                  {has(weather.rainfall?.dryPeriod) && <Fact label={ui('dryPeriod')}>{weather.rainfall.dryPeriod}</Fact>}
                  {has(weather.snowfall?.amount) && <Fact label={ui('snowfall')}>{weather.snowfall.amount}</Fact>}
                  {list(weather.snowfall?.months).length > 0 && (
                    <Fact label={ui('snowMonths')}>{formatMonthRanges(weather.snowfall.months, locale)}</Fact>
                  )}
                </dl>
              </Panel>
            )}
            {has(weather.windPatterns) && (
              <Panel title={ui('wind')}>
                <p className="text-sm leading-6 text-[var(--yh-ink-muted)]">{weather.windPatterns}</p>
              </Panel>
            )}
            {objHas(flow) && (
              <Panel title={ui('crowdsTitle')}>
                <dl>
                  {has(flow.crowdLevel) && <Fact label={ui('crowdLevel')}>{enumLabel(flow.crowdLevel)}</Fact>}
                  {has(flow.peakSeason) && <Fact label={ui('peak')}>{flow.peakSeason}</Fact>}
                  {has(flow.shoulderSeason) && <Fact label={ui('shoulder')}>{flow.shoulderSeason}</Fact>}
                  {has(flow.lowSeason) && <Fact label={ui('low')}>{flow.lowSeason}</Fact>}
                </dl>
              </Panel>
            )}
          </div>
        )}
      </>
    ));
  }

  // Nature and landscape
  const hasFeatures = objHas(nature);
  const hasLandscape =
    list(topography.terrain).length > 0 || list(topography.ecosystems).length > 0 ||
    list(topography.geologicalFeatures).length > 0 || list(r.boundaries).length > 0;
  const hasWildlife = objHas(wildlife) || has(content.wildlife);
  const hasFlora = objHas(flora);
  if (hasFeatures || hasLandscape || hasWildlife || hasFlora) {
    add('nature', ui('nav.nature'), () => (
      <>
        <SectionHeader title={ui('natureTitle')} intro={ui('natureIntro')} />
        <div className="grid gap-5 md:grid-cols-2">
          {hasFeatures && (
            <Panel title={ui('features')}>
              <Group label={ui('peaks')} items={nature.peaks} />
              <Group label={ui('lakes')} items={nature.lakes} />
              <Group label={ui('glaciers')} items={nature.glaciers} />
              <Group label={ui('passes')} items={nature.passes} />
              <Group label={ui('valleys')} items={nature.valleys} />
            </Panel>
          )}
          {hasLandscape && (
            <Panel title={ui('landscape')}>
              <Group label={ui('terrain')} items={topography.terrain} />
              <Group label={ui('ecosystems')} items={topography.ecosystems} />
              <Group label={ui('geology')} items={topography.geologicalFeatures} />
              <Group label={ui('boundaries')} items={r.boundaries} />
            </Panel>
          )}
          {hasWildlife && (
            <Panel title={ui('wildlife')}>
              {has(content.wildlife) && (
                <p className="mb-5 text-sm leading-6 text-[var(--yh-ink-muted)]">{content.wildlife}</p>
              )}
              <Group label={ui('mammals')} items={wildlife.mammals} />
              <Group label={ui('birds')} items={wildlife.birds} />
              <Group label={ui('endemic')} items={wildlife.endemic} />
              <Group label={ui('endangered')} items={wildlife.endangered} />
              <Group label={ui('parks')} items={wildlife.nationalParks} />
              <Group label={ui('protected')} items={wildlife.protectedAreas} />
              {has(wildlife.conservation) && (
                <div className="mt-5">
                  <SubLabel>{ui('conservation')}</SubLabel>
                  <p className="text-sm leading-6 text-[var(--yh-ink-muted)]">{wildlife.conservation}</p>
                </div>
              )}
            </Panel>
          )}
          {hasFlora && (
            <Panel title={ui('plants')}>
              <Group label={ui('vegetation')} items={flora.vegetation} />
              <Group label={ui('rarePlants')} items={flora.rarePlants} />
              <Group label={ui('medicinalPlants')} items={flora.medicinalPlants} />
              {has(flora.treeline) && (
                <div className="mt-5 first:mt-0 [h3+&]:mt-0">
                  <SubLabel>{ui('treeline')}</SubLabel>
                  <p className="text-sm text-[var(--yh-ink)]">{flora.treeline}</p>
                </div>
              )}
            </Panel>
          )}
        </div>
      </>
    ));
  }

  // People and culture
  const hasPeople =
    list(culture.ethnicGroups).length > 0 || list(culture.languages).length > 0 || list(culture.religions).length > 0;
  const hasTraditions =
    list(culture.traditions).length > 0 || list(culture.festivals).length > 0 || list(culture.culturalSites).length > 0;
  const hasCustoms = list(culture.localCustoms).length > 0;
  if (hasPeople || hasTraditions || hasCustoms || has(content.culture) || communities.length > 0) {
    add('culture', ui('nav.culture'), () => (
      <>
        <SectionHeader title={ui('cultureTitle')} intro={ui('cultureIntro')} />
        {has(content.culture) && <Paragraph className="mb-8 max-w-3xl">{content.culture}</Paragraph>}

        {(hasPeople || hasTraditions || hasCustoms) && (
          <div className="grid gap-5 md:grid-cols-2">
            {hasPeople && (
              <Panel title={ui('people')}>
                <Group label={ui('ethnicGroups')} items={culture.ethnicGroups} />
                <Group label={ui('languages')} items={culture.languages} />
                <Group label={ui('religions')} items={culture.religions} />
              </Panel>
            )}
            {hasTraditions && (
              <Panel title={ui('traditions')}>
                {list(culture.traditions).length > 0 && (
                  <BulletList items={list(culture.traditions).map(itemText)} className="!text-sm" />
                )}
                <Group label={ui('festivals')} items={culture.festivals} />
                <Group label={ui('sites')} items={culture.culturalSites} />
              </Panel>
            )}
            {hasCustoms && (
              <Panel title={ui('customs')} className="md:col-span-2">
                <BulletList items={list(culture.localCustoms).map(itemText)} className="!text-sm md:columns-2 md:gap-10 [&>li]:break-inside-avoid" />
              </Panel>
            )}
          </div>
        )}

        {communities.length > 0 && (
          <div className="mt-12">
            <SubTitle>{ui('communities')}</SubTitle>
            <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
              {communities.map((c, i) => (
                <li key={`${i}-${c.name}`} className="border-t border-[var(--yh-line)] pt-4">
                  <h4 className="font-semibold text-[var(--yh-ink)]">{c.name}</h4>
                  {c.description && <p className="mt-1.5 text-sm leading-6 text-[var(--yh-muted)]">{c.description}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </>
    ));
  }

  // Getting there and staying
  const hasTravelTime = has(travelTime.fromCapital) || has(travelTime.fromAirport) || has(travelTime.fromRoadhead);
  const publicTransport = list(r.publicTransport).map(itemText).filter(Boolean);
  const hasStay =
    list(stay.types).length > 0 || has(stay.quality) || has(stay.availability) || priceTiers.length > 0 || has(content.accommodation);
  const hasFacilities = objHas(facilities);
  const localTips = [
    ['dining', content.dining],
    ['shopping', content.shopping],
    ['photography', content.photography],
  ].filter(([, text]) => has(text));
  if (accessPoints.length > 0 || hasTravelTime || publicTransport.length > 0 || has(content.transportation) || hasStay || hasFacilities || localTips.length > 0) {
    add('travel', ui('nav.travel'), () => (
      <>
        <SectionHeader title={ui('travelTitle')} intro={ui('travelIntro')} />

        {(accessPoints.length > 0 || hasTravelTime || publicTransport.length > 0 || has(content.transportation)) && (
          <div className="grid items-start gap-8 lg:grid-cols-12">
            {accessPoints.length > 0 && (
              <div className={hasTravelTime || publicTransport.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'}>
                <SubTitle>{ui('accessPoints')}</SubTitle>
                <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {accessPoints.map((a, i) => (
                    <li
                      key={`${i}-${a.name}`}
                      className="rounded-xl border border-[var(--yh-line)] bg-white p-5 [.tone-white_&]:bg-[var(--yh-snow)]"
                    >
                      {a.type && (
                        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--yh-copper-deep)]">{a.type}</p>
                      )}
                      <h4 className="font-semibold leading-snug text-[var(--yh-ink)]">{a.name}</h4>
                      {a.description && <p className="mt-2 text-sm leading-6 text-[var(--yh-ink-muted)]">{a.description}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {(hasTravelTime || publicTransport.length > 0 || has(content.transportation)) && (
              <div className={`space-y-5 ${accessPoints.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12'}`}>
                {hasTravelTime && (
                  <Panel title={ui('travelTime')}>
                    <dl>
                      {has(travelTime.fromCapital) && <Fact label={ui('fromCapital')}>{travelTime.fromCapital}</Fact>}
                      {has(travelTime.fromAirport) && <Fact label={ui('fromAirport')}>{travelTime.fromAirport}</Fact>}
                      {has(travelTime.fromRoadhead) && <Fact label={ui('fromRoadhead')}>{travelTime.fromRoadhead}</Fact>}
                    </dl>
                  </Panel>
                )}
                {(publicTransport.length > 0 || has(content.transportation)) && (
                  <Panel title={ui('transport')}>
                    {has(content.transportation) && (
                      <p className="mb-4 text-sm leading-6 text-[var(--yh-ink-muted)]">{content.transportation}</p>
                    )}
                    {publicTransport.length > 0 && (
                      <>
                        <SubLabel>{ui('publicTransport')}</SubLabel>
                        <BulletList items={publicTransport} className="!text-sm" />
                      </>
                    )}
                  </Panel>
                )}
              </div>
            )}
          </div>
        )}

        {(hasStay || hasFacilities) && (
          <div className="mt-12 grid gap-5 md:grid-cols-2">
            {hasStay && (
              <Panel title={ui('accommodation')}>
                {has(content.accommodation) && (
                  <p className="mb-5 text-sm leading-6 text-[var(--yh-ink-muted)]">{content.accommodation}</p>
                )}
                <Group label={ui('stayTypes')} items={stay.types} />
                {has(stay.quality) && (
                  <div className="mt-5 first:mt-0 [h3+&]:mt-0">
                    <SubLabel>{ui('quality')}</SubLabel>
                    <p className="text-sm leading-6 text-[var(--yh-ink-muted)]">{stay.quality}</p>
                  </div>
                )}
                {has(stay.availability) && (
                  <div className="mt-5 first:mt-0 [h3+&]:mt-0">
                    <SubLabel>{ui('availability')}</SubLabel>
                    <p className="text-sm leading-6 text-[var(--yh-ink-muted)]">{stay.availability}</p>
                  </div>
                )}
                {priceTiers.length > 0 && (
                  <div className="mt-5 first:mt-0 [h3+&]:mt-0">
                    <SubLabel>{ui('priceRange')}</SubLabel>
                    <ul className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-[var(--yh-line)] bg-[var(--yh-line)]">
                      {priceTiers.map(([key, v]) => (
                        <li key={key} className="bg-white px-3 py-3 text-center [.tone-white_&]:bg-[var(--yh-snow)]">
                          <span className="block text-xs text-[var(--yh-muted)]">{ui(key)}</span>
                          <span className="mt-0.5 block text-sm font-semibold tabular-nums text-[var(--yh-ink)]">
                            {Number(v.min) > 0 && Number(v.max) > 0 && Number(v.min) !== Number(v.max)
                              ? `$${v.min}–${v.max}`
                              : `$${Number(v.max) > 0 ? v.max : v.min}`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </Panel>
            )}
            {hasFacilities && (
              <Panel title={ui('facilities')}>
                <Group label={ui('communication')} items={facilities.communication} />
                <Group label={ui('medical')} items={facilities.medical} />
                <Group label={ui('supplies')} items={facilities.supplies} />
                <Group label={ui('utilities')} items={facilities.utilities} />
              </Panel>
            )}
          </div>
        )}

        {localTips.length > 0 && (
          <div className="mt-12 grid gap-x-10 gap-y-8 border-t border-[var(--yh-line)] pt-10 md:grid-cols-2 lg:grid-cols-3">
            {localTips.map(([key, text]) => (
              <div key={key}>
                <h3 className="yh-brand mb-2 text-lg font-bold text-[var(--yh-ink)]">{ui(key)}</h3>
                <p className="text-[15px] leading-7 text-[var(--yh-ink-muted)]">{text}</p>
              </div>
            ))}
          </div>
        )}
      </>
    ));
  }

  // Gallery
  if (galleryImages.length > 0) {
    add('gallery', ui('nav.gallery'), () => (
      <>
        <SectionHeader title={ui('gallery')} />
        <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-[var(--yh-mist)]" />}>
          <TrekMedia images={galleryImages} settings={photoSettings} kind="photos" title={r.name} />
        </Suspense>
      </>
    ));
  }

  /* ------------------------ Sticky section navigation ---------------------- */

  const active = useScrollSpy(blocks.map((b) => b.id));

  return (
    <>
      <main className="bg-[var(--yh-snow)] text-[var(--yh-ink)]">
        <nav
          aria-label={ui('onThisPage')}
          className="sticky top-0 z-30 border-b md:top-8 border-[var(--yh-line)] bg-white"
        >
          <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:px-6 lg:px-8 [&::-webkit-scrollbar]:hidden">
            {blocks.map((b) => (
              <li key={b.id} className="shrink-0">
                <a
                  href={`#${b.id}`}
                  aria-current={active === b.id ? 'true' : undefined}
                  className={`block border-b-2 px-3 py-3.5 text-sm font-medium transition-colors ${
                    active === b.id
                      ? 'border-[var(--yh-copper)] text-[var(--yh-ink)]'
                      : 'border-transparent text-[var(--yh-muted)] hover:text-[var(--yh-ink)]'
                  }`}
                >
                  {b.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {blocks.map((b, i) => (
          <section
            key={b.id}
            id={b.id}
            className={`scroll-mt-14 md:scroll-mt-24 ${i % 2 === 1 ? 'tone-white border-y border-[var(--yh-line)] bg-white' : ''}`}
          >
            <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">{b.render()}</div>
          </section>
        ))}

        {/* Closing call to action */}
        <section className="bg-[var(--yh-slate)] text-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-14 sm:px-6 sm:py-16 md:flex-row md:items-center md:justify-between lg:px-8">
            <div className="max-w-xl">
              <h2 className="yh-brand text-[1.75rem] font-bold leading-tight sm:text-3xl">{ui('ctaTitle', { region: r.name })}</h2>
              <p className="mt-3 text-base leading-7 text-[var(--yh-mist)]">{ui('ctaBody')}</p>
              <p className="mt-4 text-sm text-[var(--yh-mist-deep)]">
                {ui('ctaCall')}:{' '}
                <a href={`tel:${PHONE.replace(/\s/g, '')}`} className="font-semibold text-white underline underline-offset-4">
                  {PHONE}
                </a>
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/contact" className="yh-cta-primary">
                {ui('ctaInquiry')}
              </Link>
              <Link href={`/${countrySlug}/treks`} className="yh-cta-secondary">
                {ui('ctaBrowse')}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <RegionStructuredDataLoader region={r} treks={treks} resolvedParams={resolvedParams} />

      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </>
  );
}
