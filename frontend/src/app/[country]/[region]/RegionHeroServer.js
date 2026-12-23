/**
 * Server-rendered hero for region pages.
 * Same "Alpine world" language as the country hero: full-bleed photograph,
 * region name largest, one sentence, two calls to action, then a fact strip
 * whose cells jump to the matching section below.
 */
import Image from 'next/image';
import Link from 'next/link';
import en from '@/lib/translations/en.json';
import fr from '@/lib/translations/fr.json';
import { formatMonthRanges, clip } from './regionUtils';

const DICTS = { en: en.region.ui.hero, fr: fr.region.ui.hero };

export default function RegionHeroServer({
  translatedRegion,
  translatedCountry,
  trekCount = 0,
  resolvedParams,
  language = 'en',
}) {
  const t = (key) => DICTS[language]?.[key] || DICTS.en[key] || key;
  const locale = language === 'fr' ? 'fr-FR' : 'en-US';
  const region = translatedRegion;
  const countrySlug = resolvedParams.country;
  const countryName = translatedCountry?.name || countrySlug;

  const summary = region.shortDescription || clip(region.description || region.content?.overview);
  const maxAltitude = Number(region.altitude?.max);
  const season = formatMonthRanges(region.bestMonths, locale);
  const hasClimate = season || region.climate || (region.seasons || []).length > 0;

  const stats = [
    trekCount > 0 ? [t('treks'), trekCount, '#treks'] : null,
    maxAltitude > 0 ? [t('maxAltitude'), `${Math.round(maxAltitude).toLocaleString(locale)} m`, '#overview'] : null,
    season ? [t('bestSeason'), season, hasClimate ? '#climate' : null] : null,
  ].filter(Boolean);

  return (
    <>
      <section className="relative min-h-[76vh] w-full overflow-hidden bg-[var(--yh-slate)] sm:min-h-[80vh]">
        {region.image && (
          <div className="absolute inset-0 yh-hero-media">
            <Image
              src={region.image}
              alt={`${region.name} — ${region.shortDescription || 'Trekking region'}`}
              fill
              className="object-cover object-center"
              priority
              quality={80}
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
        )}

        <div className="relative z-10 flex min-h-[76vh] w-full items-end sm:min-h-[80vh] sm:items-center">
          <div className="yh-hero-copy mx-auto w-full max-w-5xl px-5 pb-14 pt-28 sm:px-8 sm:pb-20 md:px-10">
            <nav aria-label={t('breadcrumb')} className="mb-5">
              <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[rgba(220,230,239,0.85)]">
                <li>
                  <Link href="/" className="underline-offset-4 hover:text-white hover:underline">
                    {t('home')}
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link href={`/${countrySlug}`} className="underline-offset-4 hover:text-white hover:underline">
                    {countryName}
                  </Link>
                </li>
              </ol>
            </nav>

            <h1
              className="yh-brand mb-4 text-[clamp(2.5rem,7vw,5.25rem)] font-bold leading-[1.02] tracking-[-0.02em] text-white"
              style={{ textShadow: '0 2px 24px rgb(var(--brand-slate-rgb, 11 18 32) / 0.45)' }}
            >
              {region.name}
            </h1>

            {summary && (
              <p className="mb-8 max-w-2xl text-base leading-relaxed text-[rgba(220,230,239,0.9)] sm:text-lg md:text-xl">
                {summary}
              </p>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              {trekCount > 0 ? (
                <>
                  <a href="#treks" className="yh-cta-primary">
                    {t('exploreTreks')}
                  </a>
                  <Link href="/contact" className="yh-cta-secondary">
                    {t('planTrip')}
                  </Link>
                </>
              ) : (
                <Link href="/contact" className="yh-cta-primary">
                  {t('planTrip')}
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {stats.length > 0 && (
        <section className="border-b border-[var(--yh-line)] bg-white" aria-label={t('facts')}>
          <ul
            className="mx-auto grid max-w-7xl auto-cols-fr grid-flow-col divide-x divide-[var(--yh-line)] px-0 sm:px-6 lg:px-8"
          >
            {stats.map(([label, value, href]) => {
              const body = (
                <>
                  <span className="block text-base font-semibold leading-snug tabular-nums text-[var(--yh-ink)] sm:text-2xl">
                    {value}
                  </span>
                  <span className="stat-label block truncate text-xs font-medium text-[var(--yh-muted)] sm:text-sm">
                    {label}
                  </span>
                </>
              );
              return (
                <li key={label} className="min-w-0">
                  {href ? (
                    <a
                      href={href}
                      className="block px-4 py-4 transition-colors hover:bg-[var(--yh-snow)] focus-visible:bg-[var(--yh-snow)] focus-visible:outline-none sm:px-6 sm:py-5 [&:hover_.stat-label]:text-[var(--yh-copper-deep)] [&:hover_.stat-label]:underline [&:hover_.stat-label]:underline-offset-4"
                    >
                      {body}
                    </a>
                  ) : (
                    <div className="px-4 py-4 sm:px-6 sm:py-5">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}
