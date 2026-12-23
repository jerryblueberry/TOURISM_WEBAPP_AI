"use client";
import React, { useMemo, useState, useEffect, lazy, Suspense } from 'react';
import StructuredData from '@/app/components/StructuredData';
import { generateCollectionPageSchema } from '@/lib/seo';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslatedContent } from '@/hooks/useTranslatedContent';
import { useTranslation } from '@/hooks/useTranslation';
import { getTranslatedRegion } from '@/lib/translationHelpers/region';
import { getTranslatedTrek } from '@/lib/translationHelpers/trek';
import { useLanguage } from '@/app/contexts/LanguageContext';
import {
  has, list, SectionHeader, Panel, BulletList, Tags, Fact, SubLabel, CardSkeleton, TrekCard,
} from '@/app/components/yh/primitives';
import useScrollSpy from '@/app/components/yh/useScrollSpy';

// Heavy, below-the-fold components load lazily to keep first paint fast
const GalleryDisplay = lazy(() => import('@/app/components/GalleryDisplay'));
const Footer = lazy(() => import('@/app/components/Footer'));

/* -------------------------------------------------------------------------- */
/* Presentational primitives (module level so they never remount on re-render) */
/* -------------------------------------------------------------------------- */

function RegionCard({ region, href, trekLabel, altitudeLabel }) {
  const treks = region.stats?.totalTreks;
  const maxAlt = region.altitude?.max;
  const meta = [treks ? trekLabel : null, maxAlt ? altitudeLabel : null].filter(Boolean).join('  ·  ');
  return (
    <Link
      href={href}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-[var(--yh-line)] bg-white transition-colors hover:border-[var(--yh-copper)]"
    >
      <div className="relative aspect-[4/3] bg-[var(--yh-mist)]">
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
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="yh-brand text-xl font-bold leading-snug text-[var(--yh-ink)] group-hover:text-[var(--yh-copper-deep)]">
          {region.name}
        </h3>
        {(region.shortDescription || region.description) && (
          <p className="mt-2 line-clamp-3 text-[15px] leading-6 text-[var(--yh-muted)]">
            {region.shortDescription || region.description}
          </p>
        )}
        {meta && <p className="mt-auto pt-4 text-sm font-medium text-[var(--yh-ink)]">{meta}</p>}
      </div>
    </Link>
  );
}

// Structured data for the trek collection (rendered once secondary data has streamed in)
function CountryStructuredDataLoader({ country, featuredTreks, popularTreks, resolvedParams }) {
  const countryUrl = `/${resolvedParams.country}`;
  const allTreks = [...(featuredTreks || []), ...(popularTreks || [])];
  const uniqueTreks = allTreks.filter(
    (trek, index, self) =>
      index ===
      self.findIndex(
        (t) => (t._id && trek._id && t._id.toString() === trek._id.toString()) || t.slug === trek.slug
      )
  );

  if (uniqueTreks.length === 0) return null;
  return (
    <StructuredData
      data={[
        generateCollectionPageSchema({
          name: `${country.name} Trekking Packages`,
          description: `Best trekking packages in ${country.name} - Featured and popular treks for your Himalayan adventure.`,
          url: `${countryUrl}/treks`,
          items: uniqueTreks.slice(0, 20).map((trek) => ({
            type: 'TouristTrip',
            name: trek.title,
            url: `/${resolvedParams.country}/${trek.region}/${trek.slug}`,
          })),
        }),
      ]}
    />
  );
}

export default function CountryPageClient({
  country,
  regions: initialRegions,
  featuredTreks: initialFeaturedTreks,
  popularTreks: initialPopularTreks,
  countryGallery: initialCountryGallery,
  totalTreks,
  resolvedParams,
  secondaryDataPromise,
}) {
  const { language } = useLanguage();
  const translatedCountry = useTranslatedContent(country, 'country');
  const { t } = useTranslation();
  const ui = (key, params) => t(`country.ui.${key}`, params);
  const locale = language === 'fr' ? 'fr-FR' : 'en-US';
  const fmt = (n) => (n === undefined || n === null || n === '' || isNaN(Number(n)) ? n : Number(n).toLocaleString(locale));

  // Stream secondary data (regions, treks, gallery) after first paint
  const [secondaryData, setSecondaryData] = useState({
    regions: initialRegions,
    featuredTreks: initialFeaturedTreks,
    popularTreks: initialPopularTreks,
    countryGallery: initialCountryGallery,
  });

  useEffect(() => {
    if (!secondaryDataPromise) return;
    let cancelled = false;
    Promise.resolve(secondaryDataPromise)
      .then((data) => {
        if (!cancelled && data) setSecondaryData((prev) => ({ ...prev, ...data }));
      })
      .catch((err) => {
        if (!cancelled) console.error('Error loading secondary data:', err);
      });
    return () => {
      cancelled = true;
    };
  }, [secondaryDataPromise]);

  const { regions, featuredTreks, popularTreks, countryGallery } = secondaryData;

  const translatedRegions = useMemo(
    () => (Array.isArray(regions) ? regions.map((r) => getTranslatedRegion(r, language)) : []),
    [regions, language]
  );
  const translatedFeaturedTreks = useMemo(
    () => (Array.isArray(featuredTreks) ? featuredTreks.map((tr) => getTranslatedTrek(tr, language)) : []),
    [featuredTreks, language]
  );
  const translatedPopularTreks = useMemo(
    () => (Array.isArray(popularTreks) ? popularTreks.map((tr) => getTranslatedTrek(tr, language)) : []),
    [popularTreks, language]
  );

  const c = translatedCountry;
  const slug = c.slug || resolvedParams.country;
  const content = c.content || {};
  const trekking = c.trekking || {};
  const safety = c.safety || {};
  const culture = c.culture || {};
  const links = c.externalLinks || {};
  const regionsLoading = regions === undefined || regions === null;

  // The enum comes from the untranslated record (translations may hold a localized label instead)
  const rawSafetyLevel = country?.safety?.level || safety.level;
  const safetyLevel = (level) => {
    if (!level) return t('country.values.safe');
    const key = String(level).replace(/[-_\s]+(\w)/g, (_, ch) => ch.toUpperCase());
    const label = t(`country.safetyLevels.${key}`);
    return !label || label.startsWith('country.safetyLevels.') ? level : label;
  };

  const featuredList = useMemo(() => {
    const seen = new Set();
    return [...translatedFeaturedTreks, ...translatedPopularTreks]
      .filter((tr) => {
        const key = tr._id || tr.slug;
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 6);
  }, [translatedFeaturedTreks, translatedPopularTreks]);

  /* ----------------------------- Derived values ---------------------------- */

  const highestPoint = c.topography?.highestElevation
    ? `${fmt(Math.round(Number(c.topography.highestElevation)))} m`
    : null;
  const guideState = trekking.guides?.required
    ? ui('required')
    : trekking.guides?.recommended
      ? ui('recommended')
      : ui('optional');
  const insuranceState = trekking.insurance?.required
    ? ui('required')
    : trekking.insurance?.recommended
      ? ui('recommended')
      : ui('optional');
  const seasons = list(c.seasons);
  const bestMonths = list(c.bestMonths);
  const attractions = list(content.attractions);
  const faqs = list(content.faqs).filter((f) => f.question && f.answer);
  const permits = list(trekking.permits);
  const equipment = trekking.equipment || {};
  const emergency = list(safety.emergencyNumbers);
  const festivals = list(culture.festivals);
  const reviews = list(content.testimonials || c.testimonials);
  const phone = '+977 9851134724';
  const totalTrekCount = totalTreks || c.totalTreks || c.stats?.treks || featuredList.length;

  const storyBlocks = [
    ['history', content.history],
    ['land', content.geography],
    ['wildlife', content.wildlife],
    ['adventure', content.adventure],
  ].filter(([, text]) => has(text));

  const linkItems = [
    ['officialSite', links.officialWebsite],
    ['tourismBoard', links.tourismBoard],
    ['weather', links.weather],
    ['news', links.news],
    ['wikipedia', links.wikipedia],
  ].filter(([, href]) => has(href));

  const hasFacts =
    has(c.capital) || has(c.population) || has(c.area) || !!highestPoint || has(c.currency) ||
    list(c.language).length > 0 || has(c.timezone) || has(c.callingCode) || bestMonths.length > 0 ||
    has(rawSafetyLevel) || has(trekking.difficulty);
  const hasAside = hasFacts || linkItems.length > 0;
  const overviewText = content.overview || c.description || c.shortDescription;

  /* -------------------------------- Sections ------------------------------- */

  const blocks = [];
  const add = (id, label, render) => blocks.push({ id, label, render });

  // Overview + sidebar
  add('overview', ui('nav.overview'), () => (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
      <div className={hasAside ? 'lg:col-span-8' : 'lg:col-span-12'}>
        <SectionHeader title={t('country.sections.aboutDestination', { country: c.name })} className="!mb-6 !max-w-none" />
        <div className="space-y-4 text-base leading-8 text-[var(--yh-ink-muted)] sm:text-[17px]">
          {has(overviewText) && <p>{overviewText}</p>}
        </div>

        {list(content.highlights).length > 0 && (
          <ul className="mt-8 grid gap-x-8 gap-y-3 border-t border-[var(--yh-line)] pt-8 sm:grid-cols-2">
            {list(content.highlights).map((h, i) => (
              <li
                key={`${i}-${h.slice(0, 20)}`}
                className="relative pl-5 text-[15px] leading-6 text-[var(--yh-ink)] before:absolute before:left-0 before:top-[0.6em] before:h-1.5 before:w-1.5 before:rounded-full before:bg-[var(--yh-copper)]"
              >
                {h}
              </li>
            ))}
          </ul>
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

        {has(content.travelTips) && (
          <div className="mt-10 rounded-xl border border-[var(--yh-line)] border-l-[3px] border-l-[var(--yh-copper)] bg-white p-5 sm:p-6">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper-deep)]">
              {ui('tips')}
            </h3>
            <p className="text-[15px] leading-7 text-[var(--yh-ink-muted)]">{content.travelTips}</p>
          </div>
        )}
      </div>

      {hasAside && (
      <aside className="lg:col-span-4">
        <div className="space-y-6 lg:sticky lg:top-32">
          {hasFacts && (
          <div className="rounded-xl border border-[var(--yh-line)] bg-white p-5 sm:p-6">
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper-deep)]">
              {ui('atAGlance')}
            </h3>
            <dl>
              {has(c.capital) && <Fact label={ui('capital')}>{c.capital}</Fact>}
              {has(c.population) && <Fact label={ui('population')}>{fmt(c.population)}</Fact>}
              {has(c.area) && <Fact label={ui('area')}>{fmt(c.area)} km²</Fact>}
              {highestPoint && (
                <Fact label={ui('highestPoint')}>
                  {highestPoint}
                  {c.topography?.highestPeak && (
                    <span className="mt-0.5 block text-xs font-normal text-[var(--yh-muted)]">
                      {c.topography.highestPeak}
                    </span>
                  )}
                </Fact>
              )}
              {has(c.currency) && (
                <Fact label={ui('currency')}>
                  {c.currency}
                </Fact>
              )}
              {list(c.language).length > 0 && (
                <Fact label={ui('languages')}>{list(c.language).slice(0, 3).join(', ')}</Fact>
              )}
              {has(c.timezone) && <Fact label={ui('timezone')}>{c.timezone}</Fact>}
              {has(c.callingCode) && <Fact label={ui('callingCode')}>{c.callingCode}</Fact>}
              {bestMonths.length > 0 && <Fact label={ui('bestTime')}>{bestMonths.join(', ')}</Fact>}
              {has(rawSafetyLevel) && <Fact label={ui('safety')}>{safetyLevel(rawSafetyLevel)}</Fact>}
              {has(trekking.difficulty) && (
                <Fact label={ui('trekDifficulty')}>
                  <span className="capitalize">{trekking.difficulty}</span>
                </Fact>
              )}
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

  // Places to visit
  if (attractions.length > 0) {
    add('places', ui('nav.places'), () => (
      <>
        <SectionHeader title={ui('places')} intro={ui('placesIntro')} />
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
              {a.location && <p className="mt-1 text-sm text-[var(--yh-muted)]">{a.location}</p>}
              {a.description && <p className="mt-3 text-[15px] leading-6 text-[var(--yh-ink-muted)]">{a.description}</p>}
              {a.admission && (
                <div className="mt-auto pt-4">
                  <p className="border-t border-[var(--yh-line)] pt-3 text-sm text-[var(--yh-muted)]">
                    <span className="font-medium text-[var(--yh-ink)]">{ui('admission')}: </span>
                    {a.admission}
                  </p>
                </div>
              )}
            </li>
          ))}
        </ul>
      </>
    ));
  }

  // Trekking essentials
  if (guideState && (has(trekking.guides) || permits.length || has(equipment.essential))) {
    add('trekking', ui('nav.trekking'), () => (
      <>
        <SectionHeader title={t('country.sections.trekkingInformation')} intro={ui('trekIntro')} />

        <div className="grid gap-5 md:grid-cols-2">
          <Panel title={ui('guides')}>
            <p className="text-xl font-semibold text-[var(--yh-ink)]">{guideState}</p>
            {trekking.guides?.certification && (
              <p className="mt-2 text-sm leading-6 text-[var(--yh-muted)]">{trekking.guides.certification}</p>
            )}
          </Panel>
          <Panel title={ui('insurance')}>
            <p className="text-xl font-semibold text-[var(--yh-ink)]">{insuranceState}</p>
            {list(trekking.insurance?.coverage).length > 0 && (
              <>
                <p className="mb-2 mt-3 text-sm text-[var(--yh-muted)]">{ui('cover')}</p>
                <BulletList items={trekking.insurance.coverage} className="!space-y-1.5 !text-sm" />
              </>
            )}
          </Panel>
        </div>

        {permits.length > 0 && (
          <div className="mt-12">
            <h3 className="yh-brand mb-4 text-xl font-bold text-[var(--yh-ink)]">{ui('permits')}</h3>
            <div className="overflow-hidden rounded-xl border border-[var(--yh-line)] bg-white [.tone-white_&]:bg-[var(--yh-snow)]">
              <div className="hidden grid-cols-[1.5fr_1.2fr_1fr] gap-6 border-b border-[var(--yh-line)] px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--yh-muted)] md:grid">
                <span>{ui('permit')}</span>
                <span>{ui('cost')}</span>
                <span>{ui('validity')}</span>
              </div>
              <ul className="divide-y divide-[var(--yh-line)]">
                {permits.map((p, i) => (
                  <li key={`${i}-${p.name}`} className="grid gap-1.5 px-5 py-4 md:grid-cols-[1.5fr_1.2fr_1fr] md:gap-6 md:px-6">
                    <span className="font-medium text-[var(--yh-ink)]">{p.name}</span>
                    <span className="text-[15px] text-[var(--yh-ink-muted)]">
                      <span className="text-[var(--yh-muted)] md:hidden">{ui('cost')}: </span>
                      {p.cost}
                    </span>
                    <span className="text-[15px] text-[var(--yh-ink-muted)]">
                      <span className="text-[var(--yh-muted)] md:hidden">{ui('validity')}: </span>
                      {p.duration}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {(list(equipment.essential).length > 0 || list(equipment.recommended).length > 0 || list(equipment.available).length > 0) && (
          <div className="mt-12">
            <h3 className="yh-brand mb-4 text-xl font-bold text-[var(--yh-ink)]">{ui('packing')}</h3>
            <div className="grid gap-5 md:grid-cols-3">
              {list(equipment.essential).length > 0 && (
                <Panel title={ui('essential')}>
                  <BulletList items={equipment.essential} className="!text-sm" />
                </Panel>
              )}
              {list(equipment.recommended).length > 0 && (
                <Panel title={ui('recommended')}>
                  <BulletList items={equipment.recommended} className="!text-sm" />
                </Panel>
              )}
              {list(equipment.available).length > 0 && (
                <Panel title={ui('rentFromUs')}>
                  <BulletList items={equipment.available} className="!text-sm" />
                  <Link
                    href="/resources/gear"
                    className="mt-5 inline-block text-sm font-semibold text-[var(--yh-copper-deep)] underline underline-offset-4"
                  >
                    {ui('rentGear')}
                  </Link>
                </Panel>
              )}
            </div>
          </div>
        )}
      </>
    ));
  }

  // Climate
  if (seasons.length > 0 || has(c.climate)) {
    add('climate', ui('nav.climate'), () => (
      <>
        <SectionHeader title={t('country.sections.climateWeather')} intro={ui('climateIntro')} />
        <div className="grid gap-8 lg:grid-cols-12">
          {has(c.climate) && (
            <div className="lg:col-span-7">
              <p className="text-[15px] leading-7 text-[var(--yh-ink-muted)] sm:text-base sm:leading-8">{c.climate}</p>
            </div>
          )}
          {bestMonths.length > 0 && (
            <div className="lg:col-span-5">
              <SubLabel>{ui('bestMonths')}</SubLabel>
              <Tags items={bestMonths} />
            </div>
          )}
        </div>

        {seasons.length > 0 && (
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {seasons.map((s, i) => {
              const tmp = s.temperature;
              const range =
                tmp && typeof tmp === 'object' && has(tmp.min) && has(tmp.max)
                  ? `${tmp.min}–${tmp.max} °C`
                  : typeof tmp === 'string'
                    ? tmp
                    : null;
              return (
                <li
                  key={`${i}-${s.name}`}
                  className={`flex flex-col rounded-xl border border-[var(--yh-line)] border-t-[3px] bg-white p-5 [.tone-white_&]:bg-[var(--yh-snow)] ${
                    s.ideal ? 'border-t-[var(--yh-copper)]' : 'border-t-[var(--yh-mist-deep)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="yh-brand text-lg font-bold text-[var(--yh-ink)]">{s.name}</h3>
                    {s.ideal && (
                      <span className="shrink-0 rounded-full bg-[var(--yh-copper-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--yh-copper-deep)]">
                        {ui('goodForTrekking')}
                      </span>
                    )}
                  </div>
                  {s.months && <p className="mt-1 text-sm text-[var(--yh-muted)]">{Array.isArray(s.months) ? s.months.join(', ') : s.months}</p>}
                  <dl className="mt-4 text-sm">
                    {range && <Fact label={ui('temperature')}>{range}</Fact>}
                    {s.rainfall && <Fact label={ui('rainfall')}>{s.rainfall}</Fact>}
                  </dl>
                  {s.description && <p className="mt-3 text-sm leading-6 text-[var(--yh-ink-muted)]">{s.description}</p>}
                </li>
              );
            })}
          </ul>
        )}
      </>
    ));
  }

  // Travel info: visa, safety, health, emergency
  const hasTravel =
    has(c.visaRequired) || list(c.vaccinations).length || list(c.travelWarnings).length || list(safety.concerns).length || list(safety.healthRisks).length || emergency.length;
  if (hasTravel) {
    add('travel', ui('nav.travel'), () => (
      <>
        <SectionHeader title={t('country.sections.travelInformation')} intro={ui('travelIntro')} />
        <div className="grid gap-5 lg:grid-cols-3">
          <Panel title={ui('visaEntry')}>
            {has(c.visaRequired) && (
              <p className="text-lg font-semibold text-[var(--yh-ink)]">
                {ui('visaRequired')}: {c.visaRequired ? t('country.values.yes') : t('country.values.no')}
              </p>
            )}
            {list(c.visaTypes).length > 0 && (
              <ul className="mt-3 divide-y divide-[var(--yh-line)] text-sm">
                {c.visaTypes.map((v, i) => (
                  <li key={`${i}-${v.type || v.name}`} className="flex justify-between gap-4 py-2">
                    <span className="text-[var(--yh-ink)]">{v.type || v.name}</span>
                    <span className="text-right text-[var(--yh-muted)]">{[v.duration, v.cost].filter(Boolean).join(' · ')}</span>
                  </li>
                ))}
              </ul>
            )}
            {list(c.vaccinations).length > 0 && (
              <div className="mt-5">
                <SubLabel>{ui('vaccinations')}</SubLabel>
                <Tags items={c.vaccinations} />
              </div>
            )}
            {list(c.travelWarnings).length > 0 && (
              <div className="mt-5">
                <SubLabel>{ui('warnings')}</SubLabel>
                <BulletList items={c.travelWarnings} className="!text-sm" />
              </div>
            )}
          </Panel>

          <Panel title={ui('safetyPanel')}>
            {has(rawSafetyLevel) && (
              <p className="mb-4 text-lg font-semibold text-[var(--yh-ink)]">{safetyLevel(rawSafetyLevel)}</p>
            )}
            {list(safety.concerns).length > 0 && (
              <>
                <SubLabel>{ui('concerns')}</SubLabel>
                <BulletList items={safety.concerns} className="!text-sm" />
              </>
            )}
          </Panel>

          <Panel title={ui('healthPanel')}>
            {list(safety.healthRisks).length > 0 && (
              <>
                <SubLabel>{ui('healthRisks')}</SubLabel>
                <BulletList items={safety.healthRisks} className="!text-sm" />
              </>
            )}
            {has(safety.medicalFacilities) && (
              <div className="mt-5">
                <SubLabel>{ui('medical')}</SubLabel>
                <p className="text-sm leading-6 text-[var(--yh-ink-muted)]">{safety.medicalFacilities}</p>
              </div>
            )}
          </Panel>
        </div>

        {emergency.length > 0 && (
          <div className="mt-8">
            <SubLabel>{ui('emergency')}</SubLabel>
            <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[var(--yh-line)] bg-[var(--yh-line)] md:grid-cols-4">
              {emergency.map((e, i) => (
                <li key={`${i}-${e.number}`} className="bg-white px-5 py-4 [.tone-white_&]:bg-[var(--yh-snow)]">
                  <a href={`tel:${String(e.number).replace(/\s/g, '')}`} className="block text-2xl font-semibold tabular-nums text-[var(--yh-ink)]">
                    {e.number}
                  </a>
                  <span className="text-sm text-[var(--yh-muted)]">{e.service}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </>
    ));
  }

  // Culture
  const food = culture.food || {};
  const hasCulture =
    has(food.cuisine) || list(culture.traditions).length || list(culture.etiquette).length || festivals.length || has(culture.dressCode) || list(c.religion).length || list(c.ethnicGroups).length;
  const hasFood = has(food.cuisine) || list(food.popularDishes).length > 0 || list(food.dietaryInfo).length > 0;
  if (hasCulture) {
    add('culture', ui('nav.culture'), () => (
      <>
        <SectionHeader title={t('country.sections.cultureSociety')} intro={ui('cultureIntro')} />
        <div className={`grid items-start gap-5 ${hasFood ? 'lg:grid-cols-2' : ''}`}>
          {hasFood && (
            <Panel title={ui('food')}>
              {has(food.cuisine) && <p className="text-[15px] leading-7 text-[var(--yh-ink-muted)]">{food.cuisine}</p>}
              {list(food.popularDishes).length > 0 && (
                <div className="mt-5">
                  <SubLabel>{ui('dishes')}</SubLabel>
                  {food.popularDishes.some((d) => String(d).length > 32) ? (
                    <BulletList items={food.popularDishes} className="!text-sm" />
                  ) : (
                    <Tags items={food.popularDishes} />
                  )}
                </div>
              )}
              {list(food.dietaryInfo).length > 0 && (
                <div className="mt-5">
                  <SubLabel>{ui('dietary')}</SubLabel>
                  <BulletList items={food.dietaryInfo} className="!text-sm" />
                </div>
              )}
            </Panel>
          )}
          <div className="space-y-5">
            {list(culture.traditions).length > 0 && (
              <Panel title={ui('traditions')}>
                <BulletList items={culture.traditions} className="!text-sm" />
              </Panel>
            )}
            {(list(culture.etiquette).length > 0 || has(culture.dressCode)) && (
              <Panel title={ui('etiquette')}>
                {list(culture.etiquette).length > 0 && <BulletList items={culture.etiquette} className="!text-sm" />}
                {has(culture.dressCode) && (
                  <div className={list(culture.etiquette).length > 0 ? 'mt-5' : ''}>
                    <SubLabel>{ui('dressCode')}</SubLabel>
                    <p className="text-sm leading-6 text-[var(--yh-ink-muted)]">{culture.dressCode}</p>
                  </div>
                )}
              </Panel>
            )}
            {list(c.religion).length > 0 && (
              <Panel title={ui('religions')}>
                <Tags items={c.religion} />
              </Panel>
            )}
            {list(c.ethnicGroups).length > 0 && (
              <Panel title={ui('ethnicGroups')}>
                <Tags items={c.ethnicGroups} />
              </Panel>
            )}
          </div>
        </div>

        {festivals.length > 0 && (
          <div className="mt-12">
            <h3 className="yh-brand mb-4 text-xl font-bold text-[var(--yh-ink)]">{ui('festivals')}</h3>
            <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
              {festivals.map((f, i) => (
                <li key={`${i}-${f.name}`} className="border-t border-[var(--yh-line)] pt-4">
                  {f.date && <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--yh-copper-deep)]">{f.date}</p>}
                  <h4 className="mt-1 font-semibold text-[var(--yh-ink)]">{f.name}</h4>
                  {f.significance && <p className="mt-1.5 text-sm leading-6 text-[var(--yh-muted)]">{f.significance}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </>
    ));
  }

  // Gallery
  const galleryImages = Array.isArray(countryGallery) ? countryGallery : countryGallery?.images;
  if (Array.isArray(galleryImages) && galleryImages.length > 0) {
    add('gallery', ui('nav.gallery'), () => (
      <>
        <SectionHeader title={t('country.sections.photoGallery') || ui('gallery')} />
        <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-[var(--yh-mist)]" />}>
          <GalleryDisplay
            images={galleryImages}
            title=""
            layout={countryGallery?.settings?.layout || 'grid'}
            showCaptions={countryGallery?.settings?.showCaptions !== false}
            showThumbnails={countryGallery?.settings?.showThumbnails !== false}
          />
        </Suspense>
      </>
    ));
  }

  // Regions
  if (regionsLoading || translatedRegions.length > 0) {
    add('regions', ui('nav.regions'), () => (
      <>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
          <SectionHeader className="!mb-0" title={ui('regionsTitle', { country: c.name })} intro={ui('regionsIntro')} />
          {translatedRegions.length > 6 && (
            <Link href={`/${slug}/regions`} className="text-sm font-semibold text-[var(--yh-copper-deep)] underline underline-offset-4">
              {ui('allRegions')}
            </Link>
          )}
        </div>
        {regionsLoading ? (
          <CardSkeleton />
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {translatedRegions.slice(0, 6).map((r, i) => (
              <li key={r._id || r.slug || i}>
                <RegionCard
                  region={r}
                  href={`/${slug}/${r.slug}`}
                  trekLabel={r.stats?.totalTreks === 1 ? ui('treksCountOne') : ui('treksCount', { count: r.stats?.totalTreks })}
                  altitudeLabel={ui('upTo', { value: r.altitude?.max ? fmt(r.altitude.max) : '' })}
                />
              </li>
            ))}
          </ul>
        )}
      </>
    ));
  }

  // Treks
  if (featuredList.length > 0) {
    add('treks', ui('nav.treks'), () => (
      <>
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
          <SectionHeader className="!mb-0" title={ui('treksTitle')} intro={ui('treksIntro')} />
          <Link href={`/${slug}/treks`} className="text-sm font-semibold text-[var(--yh-copper-deep)] underline underline-offset-4">
            {ui('allTreks', { count: totalTrekCount, country: c.name })}
          </Link>
        </div>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featuredList.map((tr, i) => (
            <li key={tr._id || tr.slug || i}>
              <TrekCard
                trek={tr}
                href={`/${slug}/${tr.region}/${tr.slug}`}
                daysLabel={ui('days')}
                fromLabel={ui('from')}
              />
            </li>
          ))}
        </ul>
      </>
    ));
  }

  // Reviews (only when present)
  if (reviews.length > 0) {
    add('reviews', ui('travellers'), () => (
      <>
        <SectionHeader title={ui('travellers')} />
        <ul className="grid gap-5 md:grid-cols-3">
          {reviews.slice(0, 3).map((r, i) => (
            <li key={i} className="rounded-xl border border-[var(--yh-line)] bg-white p-6 [.tone-white_&]:bg-[var(--yh-snow)]">
              <p className="text-[15px] leading-7 text-[var(--yh-ink)]">“{r.comment || r.text || r.quote}”</p>
              <p className="mt-4 text-sm font-semibold text-[var(--yh-ink)]">{r.name || r.author}</p>
            </li>
          ))}
        </ul>
      </>
    ));
  }

  // FAQ
  if (faqs.length > 0) {
    add('faq', ui('nav.faq'), () => (
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-4">
          <SectionHeader title={ui('faqTitle')} intro={ui('faqSubtitle')} className="!mb-6" />
          <p className="text-sm text-[var(--yh-muted)]">
            {ui('faqMore')}{' '}
            <Link href="/contact" className="font-semibold text-[var(--yh-copper-deep)] underline underline-offset-4">
              {ui('faqContact')}
            </Link>
          </p>
        </div>
        <div className="lg:col-span-8">
          <div className="border-t border-[var(--yh-line)]">
            {faqs.map((faq, i) => (
              <details key={`${i}-${faq.question.slice(0, 24)}`} className="group border-b border-[var(--yh-line)]" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-5 [&::-webkit-details-marker]:hidden">
                  <span>
                    {faq.category && (
                      <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.12em] text-[var(--yh-copper-deep)]">
                        {faq.category}
                      </span>
                    )}
                    <span className="text-base font-semibold leading-snug text-[var(--yh-ink)] sm:text-lg">{faq.question}</span>
                  </span>
                  <span aria-hidden="true" className="mt-0.5 text-2xl leading-none text-[var(--yh-copper)] group-open:hidden">+</span>
                  <span aria-hidden="true" className="mt-0.5 hidden text-2xl leading-none text-[var(--yh-copper)] group-open:inline">−</span>
                </summary>
                <p className="pb-6 pr-10 text-[15px] leading-7 text-[var(--yh-ink-muted)]">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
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
              <h2 className="yh-brand text-[1.75rem] font-bold leading-tight sm:text-3xl">{ui('ctaTitle', { country: c.name })}</h2>
              <p className="mt-3 text-base leading-7 text-[var(--yh-mist)]">{ui('ctaBody')}</p>
              <p className="mt-4 text-sm text-[var(--yh-mist-deep)]">
                {ui('ctaCall')}:{' '}
                <a href={`tel:${phone.replace(/\s/g, '')}`} className="font-semibold text-white underline underline-offset-4">
                  {phone}
                </a>
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/contact" className="yh-cta-primary">
                {ui('ctaInquiry')}
              </Link>
              <Link href={`/${slug}/treks`} className="yh-cta-secondary">
                {ui('ctaBrowse')}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <CountryStructuredDataLoader
        country={c}
        featuredTreks={translatedFeaturedTreks}
        popularTreks={translatedPopularTreks}
        resolvedParams={resolvedParams}
      />

      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </>
  );
}
