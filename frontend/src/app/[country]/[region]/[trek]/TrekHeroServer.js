/**
 * Server-rendered hero for trek pages.
 * Same language as the country and region heroes: full-bleed photograph, trek name largest,
 * one sentence, two calls to action, then a fact strip that jumps to the matching section.
 */
import Image from '@/components/SiteImage';
import Link from 'next/link';
import en from '@/lib/translations/en.json';
import fr from '@/lib/translations/fr.json';
import { mediaPath } from '@/lib/mediaPath';

const DICTS = { en: en.trek.ui.hero, fr: fr.trek.ui.hero };
const VALUES = { en: en.trek.ui.values, fr: fr.trek.ui.values };

export default function TrekHeroServer({
  trek,
  countryName,
  regionName,
  resolvedParams,
  language = 'en',
  whatsapp,
}) {
  const t = (key) => DICTS[language]?.[key] || DICTS.en[key] || key;
  const locale = language === 'fr' ? 'fr-FR' : 'en-US';
  const difficultyKey = String(trek.difficulty || '').toLowerCase();
  const difficulty = VALUES[language]?.[difficultyKey] || VALUES.en[difficultyKey] || trek.difficulty;
  const summary = trek.shortDescription || trek.subtitle;
  const price = trek.pricing?.priceFrom || trek.priceFrom;

  const stats = [
    trek.duration ? [t('duration'), `${trek.duration} ${t('days')}`, '#itinerary'] : null,
    difficulty ? [t('difficulty'), difficulty, '#overview'] : null,
    trek.maxAltitude ? [t('maxAltitude'), `${Number(trek.maxAltitude).toLocaleString(locale)} m`, '#overview'] : null,
    price ? [t('from'), `$${Number(price).toLocaleString('en-US')}`, '#book-now'] : null,
  ].filter(Boolean);

  return (
    <>
      <section className="relative min-h-[76vh] w-full overflow-hidden bg-[var(--yh-slate)] sm:min-h-[80vh]">
        {trek.featuredImage && (
          <div className="absolute inset-0 yh-hero-media">
            <Image
              src={mediaPath(trek.featuredImage)}
              alt={trek.title}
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
            <nav aria-label={t('breadcrumb')} className="mb-4 sm:mb-5">
              <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-white/90">
                <li>
                  <Link href="/" className="underline-offset-4 hover:text-white hover:underline">
                    {t('home')}
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link href={`/${resolvedParams.country}`} className="underline-offset-4 hover:text-white hover:underline">
                    {countryName}
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link
                    href={`/${resolvedParams.country}/${resolvedParams.region}`}
                    className="underline-offset-4 hover:text-white hover:underline"
                  >
                    {regionName}
                  </Link>
                </li>
              </ol>
            </nav>

            <h1 className="yh-brand mb-4 max-w-4xl text-balance text-[clamp(2.15rem,6.4vw,5.25rem)] font-bold leading-[1.02] tracking-[-0.02em] text-white">
              {trek.title}
            </h1>

            {summary && (
              <p className="mb-7 max-w-xl text-base leading-relaxed text-white sm:mb-8 sm:text-lg md:text-xl">
                {summary}
              </p>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <a href="#book-now" className="yh-cta-primary">
                {t('book')}
              </a>
              {whatsapp && (
                <a
                  href={`https://wa.me/${String(whatsapp).replace(/[^\d]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="yh-cta-secondary bg-[rgb(11_18_32_/_0.28)]"
                >
                  {t('whatsapp')}
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {stats.length > 0 && (
        <section className="border-b border-[var(--yh-line)] bg-white" aria-label={t('facts')}>
          <ul className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-[var(--yh-line)] px-0 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none sm:divide-y-0 sm:px-6 lg:px-8">
            {stats.map(([label, value, href]) => (
              <li key={label} className="min-w-0">
                <a
                  href={href}
                  className="block px-4 py-4 transition-colors hover:bg-[var(--yh-snow)] focus-visible:bg-[var(--yh-snow)] focus-visible:outline-none sm:px-6 sm:py-5"
                >
                  <span className="block text-base font-semibold leading-snug tabular-nums text-[var(--yh-ink)] sm:text-2xl">
                    {value}
                  </span>
                  <span className="block truncate text-xs font-medium text-[var(--yh-muted)] sm:text-sm">{label}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
