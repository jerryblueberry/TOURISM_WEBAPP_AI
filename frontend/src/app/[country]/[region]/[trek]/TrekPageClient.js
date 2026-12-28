"use client";
import { lazy, Suspense, useState } from 'react';
import Link from 'next/link';
import { FileText } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useLanguage } from '@/app/contexts/LanguageContext';
import {
  has, list, SectionHeader, Panel, BulletList, Chips, Fact, SubLabel, TrekCard,
} from '@/app/components/yh/primitives';
import useScrollSpy from '@/app/components/yh/useScrollSpy';
import useTrekSections from './useTrekSections';
import TrekMedia from '@/app/components/TrekMedia';
import TrekResources, { trekResourcesNavLabel } from '@/app/components/TrekResources';
import { hasTrekResources } from '@/lib/trekResources';
import SectionLoader from '../../SectionLoader';
import InquiryForm from '@/components/InquiryForm';
import StickyCtaBar from '@/components/StickyCtaBar';

const Footer = lazy(() => import('@/app/components/Footer'));

const PHONE = '+977 9851134724';

const textOf = (value) => (value && typeof value === 'object' ? value.name || value.title || value.label || '' : value);
const items = (value) => list(value).map(textOf).filter(Boolean);
const labelOf = (value) => (has(value) ? String(value).replace(/[-_]+/g, ' ') : '');

function Group({ label, value }) {
  const values = items(value);
  if (!values.length) return null;
  return (
    <div className="mt-5 first:mt-0">
      <SubLabel>{label}</SubLabel>
      <Chips items={values} />
    </div>
  );
}

const ITINERARY_PREVIEW = 6;

function dayMeta(day, fmt) {
  const altitude = day.altitude?.end ?? day.altitude;
  return [
    altitude ? `${fmt(altitude)} m` : null,
    day.distanceKm ? `${fmt(day.distanceKm)} km` : null,
    textOf(day.accommodation) || null,
    day.meals || null,
  ].filter(Boolean);
}

function ItineraryList({ days, ui, fmt }) {
  const long = days.length > ITINERARY_PREVIEW;
  const [showAll, setShowAll] = useState(false);
  const [open, setOpen] = useState(0);
  const visible = long && !showAll ? ITINERARY_PREVIEW : days.length;

  return (
    <>
      <ol className="divide-y divide-[var(--yh-line)] overflow-hidden rounded-xl border border-[var(--yh-line)] bg-white">
        {days.map((day, i) => {
          const meta = dayMeta(day, fmt);
          const expanded = open === i;
          const panelId = `itinerary-day-${day.day || i + 1}`;
          return (
            <li key={day.day || i} className={i >= visible ? 'hidden' : ''}>
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => setOpen(expanded ? -1 : i)}
                className="grid w-full grid-cols-[auto_1fr_auto] items-start gap-x-3 px-4 py-3.5 text-left sm:grid-cols-[4.5rem_1fr_auto] sm:gap-x-5 sm:px-6 sm:py-4"
              >
                <span className="pt-0.5 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--yh-copper-deep)] sm:text-sm sm:normal-case sm:tracking-normal">
                  {ui('day')} {day.day || i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold leading-snug text-[var(--yh-ink)]">{day.title}</span>
                  {meta.length > 0 && (
                    <span className="mt-1 block text-sm leading-5 text-[var(--yh-muted)]">{meta.join(' · ')}</span>
                  )}
                </span>
                <span aria-hidden="true" className="pt-0.5 text-xl leading-none text-[var(--yh-copper)]">
                  {expanded ? '−' : '+'}
                </span>
              </button>
              <div id={panelId} hidden={!expanded} className="px-4 pb-4 sm:px-6 sm:pb-5 sm:pl-[calc(1.5rem+4.5rem+1.25rem)]">
                {has(day.description) && (
                  <p className="max-w-3xl text-[15px] leading-7 text-[var(--yh-ink-muted)]">{day.description}</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {long && (
        <button
          type="button"
          onClick={() => {
            setShowAll((value) => !value);
            if (showAll) setOpen(0);
          }}
          className="mt-4 text-sm font-semibold text-[var(--yh-copper-deep)] underline underline-offset-4"
        >
          {showAll ? ui('showFewerDays') : ui('showAllDays', { count: days.length })}
        </button>
      )}
    </>
  );
}

function Note({ label, children }) {
  if (!has(children)) return null;
  return (
    <div className="mt-5 first:mt-0">
      <SubLabel>{label}</SubLabel>
      <p className="text-[15px] leading-7 text-[var(--yh-ink-muted)]">{children}</p>
    </div>
  );
}

export default function TrekPageClient({
  trek,
  sections,
  laterSections,
  relatedTreks,
  resolvedParams,
  whatsapp,
  regionName,
}) {
  const { language } = useLanguage();
  const { t } = useTranslation();
  const ui = (key, params) => t(`trek.ui.${key}`, params);
  const locale = language === 'fr' ? 'fr-FR' : 'en-US';
  const fmt = (n) => (n === undefined || n === null || n === '' || Number.isNaN(Number(n)) ? n : Number(n).toLocaleString(locale));

  const { trek: tr, waiting, failed, load } = useTrekSections({
    trek,
    slug: trek.slug || resolvedParams.trek,
    language,
    later: laterSections,
  });

  const difficultyKey = String(tr.difficulty || '').toLowerCase();
  const difficultyLabel = ui(`values.${difficultyKey}`);
  const difficulty = !difficultyLabel || difficultyLabel.startsWith('trek.ui.') ? tr.difficulty : difficultyLabel;
  const monthName = (month) =>
    Number.isInteger(Number(month)) && Number(month) >= 1 && Number(month) <= 12
      ? new Date(2020, Number(month) - 1, 1).toLocaleString(locale, { month: 'long' })
      : month;
  const bestMonths = list(tr.bestMonths).map(monthName);
  const price = tr.pricing?.priceFrom || tr.priceFrom;
  const overview = tr.overview || tr.description || tr.shortDescription;
  const highlights = items(tr.content?.highlights?.length ? tr.content.highlights : tr.highlights);
  const days = list(tr.itinerary);
  const includes = items(tr.pricing?.priceIncludes);
  const excludes = items(tr.pricing?.priceExcludes);
  const faqs = list(tr.content?.faq).filter((faq) => faq?.question && faq?.answer);
  const gallery = tr.gallery;
  const galleryImages = list(gallery?.images).length ? gallery.images : list(gallery);
  const routeImages = list(tr.routeImages);
  const photoSettings = tr.mediaDisplay?.photos || (gallery && !Array.isArray(gallery) ? {
    layout: gallery.layout,
    showCaptions: gallery.showCaptions,
    showThumbnails: gallery.showThumbnails,
  } : undefined);
  const mapSettings = tr.mediaDisplay?.routeMaps;
  const mapsInItinerary = mapSettings?.placement === 'itinerary' && days.length > 0;
  const itineraryMaps = list(tr.itineraryRouteImages);
  const regionHref = `/${resolvedParams.country}/${resolvedParams.region}`;

  const blocks = [];
  const add = (id, label, render) => blocks.push({ id, label, render });

  add('overview', ui('nav.overview'), () => (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
      <div className="lg:col-span-8">
        <SectionHeader title={ui('about')} className="!mb-6 !max-w-none" />
        {has(overview) && <p className="text-base leading-8 text-[var(--yh-ink-muted)] sm:text-[17px]">{overview}</p>}
        {highlights.length > 0 && (
          <div className="mt-8 border-t border-[var(--yh-line)] pt-8">
            <h3 className="yh-brand mb-4 text-lg font-bold text-[var(--yh-ink)]">{ui('highlights')}</h3>
            <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {highlights.map((item, i) => (
                <li
                  key={`${i}-${item.slice(0, 20)}`}
                  className="relative pl-5 text-[15px] leading-6 text-[var(--yh-ink)] before:absolute before:left-0 before:top-[0.6em] before:h-1.5 before:w-1.5 before:rounded-full before:bg-[var(--yh-copper)]"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}
        {(items(tr.content?.challenges).length > 0 || items(tr.content?.rewards).length > 0) && (
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {items(tr.content?.challenges).length > 0 && (
              <Panel title={ui('challenges')}>
                <BulletList items={items(tr.content.challenges)} className="!text-sm" />
              </Panel>
            )}
            {items(tr.content?.rewards).length > 0 && (
              <Panel title={ui('rewards')}>
                <BulletList items={items(tr.content.rewards)} className="!text-sm" />
              </Panel>
            )}
          </div>
        )}
      </div>
      <aside className="lg:col-span-4">
        <div className="space-y-6 lg:sticky lg:top-32">
          <div id="book-now" className="rounded-xl border border-[var(--yh-line)] bg-white p-5 sm:p-6">
            {price ? (
              <p className="mb-4 text-sm text-[var(--yh-muted)]">
                {ui('price')}{' '}
                <span className="text-2xl font-semibold text-[var(--yh-ink)]">${Number(price).toLocaleString('en-US')}</span>{' '}
                {ui('perPerson')}
              </p>
            ) : null}
            <InquiryForm trekId={tr.id || tr._id} whatsappNumber={whatsapp} />
          </div>
          <div className="rounded-xl border border-[var(--yh-line)] bg-white p-5 sm:p-6">
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper-deep)]">{ui('atAGlance')}</h3>
            <dl>
              {tr.duration ? <Fact label={ui('hero.duration')}>{tr.duration} {ui('hero.days')}</Fact> : null}
              {difficulty ? <Fact label={ui('hero.difficulty')}>{difficulty}</Fact> : null}
              {tr.maxAltitude ? <Fact label={ui('hero.maxAltitude')}>{fmt(tr.maxAltitude)} m</Fact> : null}
              {tr.altitudeGain ? <Fact label={ui('altitudeGain')}>{fmt(tr.altitudeGain)} m</Fact> : null}
              {has(tr.startPoint) ? <Fact label={ui('start')}>{tr.startPoint}</Fact> : null}
              {has(tr.endPoint) ? <Fact label={ui('end')}>{tr.endPoint}</Fact> : null}
              {has(tr.routeType) ? <Fact label={ui('route')}><span className="capitalize">{labelOf(tr.routeType)}</span></Fact> : null}
              {tr.totalDistance ? <Fact label={ui('distance')}>{fmt(tr.totalDistance)} km</Fact> : null}
              {tr.averageWalkingHours ? <Fact label={ui('walking')}>{fmt(tr.averageWalkingHours)} {ui('hours')}</Fact> : null}
              {tr.groupSize?.min || tr.groupSize?.max ? (
                <Fact label={ui('group')}>{[tr.groupSize.min, tr.groupSize.max].filter(Boolean).join('–')}</Fact>
              ) : null}
              {bestMonths.length > 0 ? <Fact label={ui('bestTime')}>{bestMonths.join(', ')}</Fact> : null}
            </dl>
          </div>
        </div>
      </aside>
    </div>
  ));

  if (days.length > 0) {
    add('itinerary', ui('nav.itinerary'), () => (
      <>
        <SectionHeader title={ui('itinerary')} intro={ui('itineraryIntro')} />
        <ItineraryList days={days} ui={ui} fmt={fmt} />
        {tr.resources?.documents?.some((doc) => doc.kind === 'itinerary') && (
          <a
            href="#resources"
            className="mt-4 flex w-fit items-center gap-2 rounded text-sm font-semibold text-[var(--yh-copper-deep)] underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yh-copper)] focus-visible:ring-offset-2"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            {language === 'fr' ? 'Consulter l’itinéraire en PDF' : 'Get the PDF itinerary'}
          </a>
        )}
        {mapsInItinerary && itineraryMaps.length > 0 && (
          <div id="route-map" className="mt-10 scroll-mt-24 sm:mt-14">
            <h3 className="yh-brand mb-5 text-xl font-bold text-[var(--yh-ink)] sm:text-2xl">{ui('routeMap')}</h3>
            <TrekMedia images={itineraryMaps} settings={mapSettings} kind="routeMaps" title={ui('routeMap')} />
          </div>
        )}
      </>
    ));
  }

  if (includes.length || excludes.length || has(tr.pricing?.priceNotes) || has(tr.pricing?.cancellationPolicy)) {
    add('cost', ui('nav.cost'), () => (
      <>
        <SectionHeader title={ui('cost')} />
        <div className="grid gap-5 md:grid-cols-2">
          {includes.length > 0 && (
            <Panel title={ui('included')}>
              <BulletList items={includes} className="!text-sm" />
            </Panel>
          )}
          {excludes.length > 0 && (
            <Panel title={ui('notIncluded')}>
              <BulletList items={excludes} className="!text-sm" />
            </Panel>
          )}
        </div>
        {has(tr.pricing?.priceNotes) && (
          <p className="mt-6 text-[15px] leading-7 text-[var(--yh-ink-muted)]">{tr.pricing.priceNotes}</p>
        )}
        {has(tr.pricing?.cancellationPolicy) && (
          <div className="mt-6 rounded-xl border border-[var(--yh-line)] border-l-[3px] border-l-[var(--yh-copper)] bg-white p-5">
            <SubLabel>{ui('cancellation')}</SubLabel>
            <p className="text-[15px] leading-7 text-[var(--yh-ink-muted)]">{tr.pricing.cancellationPolicy}</p>
          </div>
        )}
      </>
    ));
  }

  if (sections.includes('gallery')) {
    add('gallery', ui('nav.gallery'), () => (
      <>
        <SectionHeader
          title={galleryImages.length === 0 && routeImages.length > 0 ? ui('routeMap') : ui('gallery')}
          className="!mb-6 sm:!mb-8"
        />
        {galleryImages.length > 0 && (
          <TrekMedia images={galleryImages} settings={photoSettings} kind="photos" title={tr.title} />
        )}
        {!mapsInItinerary && routeImages.length > 0 && (
          <div id="route-map" className={`scroll-mt-24 ${galleryImages.length ? 'mt-10 border-t border-[var(--yh-line)] pt-10 sm:mt-14 sm:pt-12' : ''}`}>
            {galleryImages.length > 0 && (
              <h3 className="yh-brand mb-5 text-xl font-bold text-[var(--yh-ink)] sm:text-2xl">{ui('routeMap')}</h3>
            )}
            <TrekMedia images={routeImages} settings={mapSettings} kind="routeMaps" title={ui('routeMap')} />
          </div>
        )}
      </>
    ));
  }

  if (sections.includes('stay')) {
    add('stay', ui('nav.stay'), () => {
      const stay = tr.accommodation || {};
      const meals = tr.meals || {};
      const travel = tr.transportation || {};
      const guide = tr.guide || {};
      return (
        <>
          <SectionHeader title={ui('stay')} intro={ui('stayIntro')} />
          <div className="grid gap-5 md:grid-cols-2">
            {(items(stay.types).length > 0 || has(stay.standard) || has(stay.sharing) || items(stay.facilities).length > 0) && (
              <Panel title={ui('accommodation')}>
                <Group label={ui('types')} value={stay.types} />
                {has(stay.standard) && <Note label={ui('standard')}><span className="capitalize">{labelOf(stay.standard)}</span></Note>}
                {has(stay.sharing) && <Note label={ui('sharing')}><span className="capitalize">{labelOf(stay.sharing) === 'twin' ? (language === 'fr' ? 'lits jumeaux' : 'twin sharing') : labelOf(stay.sharing)}</span></Note>}
                <Group label={ui('facilities')} value={stay.facilities} />
              </Panel>
            )}
            {(items(meals.included).length > 0 || items(meals.cuisine).length > 0 || has(meals.waterAvailability)) && (
              <Panel title={ui('meals')}>
                <Group label={ui('included')} value={meals.included} />
                <Group label={ui('cuisine')} value={meals.cuisine} />
                <Group label={ui('diet')} value={meals.dietaryOptions} />
                <Note label={ui('water')}>{meals.waterAvailability}</Note>
                <Note label={ui('alcohol')}>{meals.alcoholPolicy}</Note>
              </Panel>
            )}
            {(has(travel.startLocation) || items(travel.included).length > 0 || items(travel.vehicle).length > 0) && (
              <Panel title={ui('transport')}>
                {has(travel.startLocation) && <Fact label={ui('pickup')}>{travel.startLocation}</Fact>}
                {has(travel.endLocation) && <Fact label={ui('dropoff')}>{travel.endLocation}</Fact>}
                {has(travel.duration) && <Fact label={ui('travelTime')}>{travel.duration}</Fact>}
                <Group label={ui('included')} value={travel.included} />
                <Group label={ui('vehicles')} value={travel.vehicle} />
              </Panel>
            )}
            {(guide.included || guide.porterIncluded || has(guide.ratio) || items(guide.language).length > 0) && (
              <Panel title={ui('guide')}>
                {guide.included != null && <Fact label={ui('guideIncluded')}>{guide.included ? ui('yes') : ui('no')}</Fact>}
                {guide.porterIncluded != null && <Fact label={ui('porterIncluded')}>{guide.porterIncluded ? ui('yes') : ui('no')}</Fact>}
                {has(guide.ratio) && <Fact label={ui('guideRatio')}>{guide.ratio}</Fact>}
                {has(guide.porterRatio) && <Fact label={ui('porterRatio')}>{guide.porterRatio}</Fact>}
                <Group label={ui('languages')} value={guide.language} />
                <Group label={ui('guide')} value={guide.qualifications} />
              </Panel>
            )}
          </div>
        </>
      );
    });
  }

  if (sections.includes('seasons')) {
    add('seasons', ui('nav.seasons'), () => (
      <>
        <SectionHeader title={ui('seasons')} />
        {has(tr.weatherConditions) && <p className="max-w-3xl text-[15px] leading-7 text-[var(--yh-ink-muted)] sm:text-base sm:leading-8">{tr.weatherConditions}</p>}
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {items(tr.bestSeason).length > 0 && <Panel title={ui('bestSeasons')}><Chips items={items(tr.bestSeason)} /></Panel>}
          {items(tr.peakSeason).length > 0 && <Panel title={ui('peak')}><Chips items={items(tr.peakSeason)} /></Panel>}
          {items(tr.offSeason).length > 0 && <Panel title={ui('off')}><Chips items={items(tr.offSeason)} /></Panel>}
          {items(tr.availableMonths).length > 0 && <Panel title={ui('runs')}><Chips items={items(tr.availableMonths)} /></Panel>}
        </div>
        {has(tr.trailCondition) && (
          <div className="mt-8">
            <SubLabel>{ui('trail')}</SubLabel>
            <p className="max-w-3xl text-[15px] leading-7 text-[var(--yh-ink-muted)]">{tr.trailCondition}</p>
          </div>
        )}
      </>
    ));
  }

  if (sections.includes('prepare')) {
    add('prepare', ui('nav.prepare'), () => {
      const kit = tr.equipment || {};
      const health = tr.health || {};
      const safety = tr.safety || {};
      const insurance = tr.insurance || {};
      const permits = list(tr.permits).filter((permit) => permit?.name);
      const age = tr.ageRestriction || {};
      return (
        <>
          <SectionHeader title={ui('prepare')} intro={ui('prepareIntro')} />
          <dl className="mb-8 grid gap-x-10 sm:grid-cols-2">
            {has(tr.fitnessLevel) && <Fact label={ui('fitness')}><span className="capitalize">{labelOf(tr.fitnessLevel)}</span></Fact>}
            {has(tr.technicalGrade) && <Fact label={ui('grade')}>{tr.technicalGrade}</Fact>}
            {tr.restDays != null && tr.restDays !== '' && <Fact label={ui('restDays')}>{fmt(tr.restDays)}</Fact>}
            {tr.acclimatizationDays != null && tr.acclimatizationDays !== '' && <Fact label={ui('acclimatisation')}>{fmt(tr.acclimatizationDays)}</Fact>}
            {tr.startingAltitude ? <Fact label={ui('startAltitude')}>{fmt(tr.startingAltitude)} m</Fact> : null}
            {tr.averageAltitude ? <Fact label={ui('averageAltitude')}>{fmt(tr.averageAltitude)} m</Fact> : null}
            {(age.min || age.max) && <Fact label={ui('age')}>{[age.min, age.max].filter((v) => v != null && v !== '').join('–')}</Fact>}
          </dl>
          <div className="grid gap-5 md:grid-cols-2">
            {(items(kit.provided).length || items(kit.required).length || items(kit.recommended).length || items(kit.rentable).length) ? (
              <Panel title={ui('equipment')}>
                <Group label={ui('provided')} value={kit.provided} />
                <Group label={ui('required')} value={kit.required} />
                <Group label={ui('recommended')} value={kit.recommended} />
                <Group label={ui('rent')} value={kit.rentable} />
                {has(kit.packingList) && (
                  <a href={kit.packingList} className="mt-5 inline-block text-sm font-semibold text-[var(--yh-copper-deep)] underline underline-offset-4">
                    {ui('packing')}
                  </a>
                )}
              </Panel>
            ) : null}
            {(items(health.vaccinationsRequired).length || items(health.vaccinationsRecommended).length || has(health.altitudeSickness) || has(health.medicalChecks) || has(health.emergencyEvacuation)) ? (
              <Panel title={ui('health')}>
                <Group label={ui('vaccinesRequired')} value={health.vaccinationsRequired} />
                <Group label={ui('vaccinesRecommended')} value={health.vaccinationsRecommended} />
                <Note label={ui('medical')}>{health.medicalChecks}</Note>
                <Note label={ui('altitude')}>{health.altitudeSickness}</Note>
                <Note label={ui('evacuation')}>{health.emergencyEvacuation}</Note>
              </Panel>
            ) : null}
            {(has(safety.riskLevel) || items(safety.hazards).length || items(safety.safetyMeasures).length) ? (
              <Panel title={ui('safety')}>
                {has(safety.riskLevel) && <Fact label={ui('risk')}><span className="capitalize">{labelOf(safety.riskLevel)}</span></Fact>}
                <Group label={ui('hazards')} value={safety.hazards} />
                <Group label={ui('measures')} value={safety.safetyMeasures} />
                <Note label={ui('emergency')}>{safety.emergencyProcedures}</Note>
                <Group label={ui('devices')} value={safety.communicationDevices} />
              </Panel>
            ) : null}
            {(insurance.required || insurance.recommended || has(insurance.minimumCoverage)) ? (
              <Panel title={ui('insurance')}>
                <p className="text-lg font-semibold text-[var(--yh-ink)]">
                  {insurance.required ? ui('insuranceRequired') : insurance.recommended ? ui('insuranceRecommended') : ui('insurance')}
                </p>
                {has(insurance.minimumCoverage) && <Note label={ui('coverage')}>{insurance.minimumCoverage}</Note>}
                <Group label={ui('insurance')} value={insurance.recommendations} />
              </Panel>
            ) : null}
          </div>
          {permits.length > 0 && (
            <div className="mt-10 overflow-hidden rounded-xl border border-[var(--yh-line)] bg-white">
              <div className="hidden grid-cols-[1.4fr_1fr_1fr] gap-6 border-b border-[var(--yh-line)] px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--yh-muted)] md:grid">
                <span>{ui('permit')}</span>
                <span>{ui('permitCost')}</span>
                <span>{ui('validity')}</span>
              </div>
              <ul className="divide-y divide-[var(--yh-line)]">
                {permits.map((permit, i) => (
                  <li key={`${i}-${permit.name}`} className="grid gap-1.5 px-5 py-4 md:grid-cols-[1.4fr_1fr_1fr] md:gap-6 md:px-6">
                    <span className="font-medium text-[var(--yh-ink)]">{permit.name}</span>
                    <span className="text-[15px] text-[var(--yh-ink-muted)]">{permit.cost}</span>
                    <span className="text-[15px] text-[var(--yh-ink-muted)]">{permit.validityPeriod || permit.duration}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {items(tr.content?.preparation).length > 0 && <Panel title={ui('preparation')}><BulletList items={items(tr.content.preparation)} className="!text-sm" /></Panel>}
            {items(tr.content?.training).length > 0 && <Panel title={ui('training')}><BulletList items={items(tr.content.training)} className="!text-sm" /></Panel>}
          </div>
          <Note label={ui('expectations')}>{tr.content?.expectations}</Note>
          <Note label={ui('photography')}>{tr.content?.photography}</Note>
          <Note label={ui('responsible')}>{tr.content?.sustainability}</Note>
        </>
      );
    });
  }

  if (sections.includes('culture')) {
    add('culture', ui('nav.culture'), () => {
      const culture = tr.cultural || {};
      const nature = tr.environmental || {};
      return (
        <>
          <SectionHeader title={ui('culture')} />
          <div className="grid gap-5 md:grid-cols-2">
            {(items(culture.communities).length || items(culture.languages).length || items(culture.traditions).length || items(culture.etiquette).length || items(culture.culturalSites).length) ? (
              <Panel title={ui('culture')}>
                <Group label={ui('communities')} value={culture.communities} />
                <Group label={ui('languages')} value={culture.languages} />
                <Group label={ui('traditions')} value={culture.traditions} />
                <Group label={ui('etiquette')} value={culture.etiquette} />
                <Group label={ui('sites')} value={culture.culturalSites} />
              </Panel>
            ) : null}
            {(items(nature.ecosystem).length || items(nature.wildlife).length || items(nature.flora).length || has(nature.conservation) || items(nature.leaveNoTrace).length) ? (
              <Panel title={ui('ecosystem')}>
                <Group label={ui('ecosystem')} value={nature.ecosystem} />
                <Group label={ui('wildlife')} value={nature.wildlife} />
                <Group label={ui('flora')} value={nature.flora} />
                <Note label={ui('conservation')}>{nature.conservation}</Note>
                <Group label={ui('leaveNoTrace')} value={nature.leaveNoTrace} />
              </Panel>
            ) : null}
          </div>
        </>
      );
    });
  }

  if (hasTrekResources(tr.resources)) {
    add('resources', trekResourcesNavLabel(tr.resources, language), () => <TrekResources resources={tr.resources} poster={tr.resourcePoster} />);
  }

  if (relatedTreks?.length > 0) {
    add('related', ui('nav.related'), () => (
      <>
        <SectionHeader title={ui('related', { region: regionName })} intro={ui('relatedIntro')} />
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {relatedTreks.map((related) => (
            <li key={related._id || related.slug}>
              <TrekCard
                trek={{ ...related, place: regionName }}
                href={`${regionHref}/${related.slug}`}
                daysLabel={ui('hero.days')}
                fromLabel={ui('hero.from')}
                numberLocale={locale}
              />
            </li>
          ))}
        </ul>
      </>
    ));
  }

  if (sections.includes('faq')) {
    add('faq', ui('nav.faq'), () => (
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-4">
          <SectionHeader title={ui('faqTitle')} intro={ui('faqIntro')} className="!mb-6" />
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
                  <span className="text-base font-semibold leading-snug text-[var(--yh-ink)] sm:text-lg">{faq.question}</span>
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

  const active = useScrollSpy(blocks.map((block) => block.id));

  return (
    <>
      <main className="bg-[var(--yh-snow)] text-[var(--yh-ink)]">
        <nav aria-label={ui('onThisPage')} className="sticky top-0 z-30 border-b border-[var(--yh-line)] bg-white md:top-8">
          <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:px-6 lg:px-8 [&::-webkit-scrollbar]:hidden">
            {blocks.map((block) => (
              <li key={block.id} className="shrink-0">
                <a
                  href={`#${block.id}`}
                  aria-current={active === block.id ? 'true' : undefined}
                  className={`block border-b-2 px-3 py-3.5 text-sm font-medium transition-colors ${
                    active === block.id
                      ? 'border-[var(--yh-copper)] text-[var(--yh-ink)]'
                      : 'border-transparent text-[var(--yh-muted)] hover:text-[var(--yh-ink)]'
                  }`}
                >
                  {block.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {blocks.map((block, i) => (
          <section
            key={block.id}
            id={block.id}
            className={`scroll-mt-14 md:scroll-mt-24 ${i % 2 === 1 ? 'border-y border-[var(--yh-line)] bg-white' : ''}`}
          >
            <div className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${block.id === 'resources' ? 'py-10 sm:py-12' : 'py-14 sm:py-20'}`}>
              {waiting(block.id) ? (
                <SectionLoader
                  onNear={() => load(block.id)}
                  failed={failed[block.id]}
                  loadingLabel={ui('sectionLoading')}
                  retryLabel={ui('sectionRetry')}
                />
              ) : (
                block.render()
              )}
            </div>
          </section>
        ))}

        <section className="bg-[var(--yh-slate)] text-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-14 sm:px-6 sm:py-16 md:flex-row md:items-center md:justify-between lg:px-8">
            <div className="max-w-xl">
              <h2 className="yh-brand text-[1.75rem] font-bold leading-tight sm:text-3xl">{ui('ctaTitle', { trek: tr.title })}</h2>
              <p className="mt-3 text-base leading-7 text-[var(--yh-mist)]">{ui('ctaBody')}</p>
              <p className="mt-4 text-sm text-[var(--yh-mist-deep)]">
                {ui('ctaCall')}:{' '}
                <a href={`tel:${PHONE.replace(/\s/g, '')}`} className="font-semibold text-white underline underline-offset-4">
                  {PHONE}
                </a>
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <a href="#book-now" className="yh-cta-primary">{ui('ctaInquiry')}</a>
              <Link href={`${regionHref}/treks`} className="yh-cta-secondary">{ui('ctaBrowse')}</Link>
            </div>
          </div>
        </section>
      </main>

      <StickyCtaBar
        whatsappNumber={whatsapp}
        onInquiryClick={() => document.getElementById('book-now')?.scrollIntoView({ behavior: 'smooth' })}
      />

      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </>
  );
}
