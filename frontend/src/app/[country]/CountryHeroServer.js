/**
 * Server-Rendered Hero Section for Country Pages
 * Alpine world: full-bleed photograph, destination name largest, one sentence, CTAs.
 */
import Image from 'next/image';
import Link from 'next/link';

function getTranslation(key, language = 'en') {
  const translations = {
    en: {
      'country.stats.trekRoutes': 'Trek Routes',
      'country.stats.regions': 'Regions',
      'country.stats.maxAltitude': 'Max Altitude',
      'country.fields.exploreTreks': 'Explore Treks',
      'country.fields.exploreRegions': 'Explore Regions',
      'country.fields.learnMore': 'Learn More',
    },
    fr: {
      'country.stats.trekRoutes': 'Routes de Randonnée',
      'country.stats.regions': 'Régions',
      'country.stats.maxAltitude': 'Altitude Max',
      'country.fields.exploreTreks': 'Explorer les Randonnées',
      'country.fields.exploreRegions': 'Explorer les Régions',
      'country.fields.learnMore': 'En savoir plus',
    },
  };

  return translations[language]?.[key] || translations.en[key] || key;
}

export default function CountryHeroServer({
  translatedCountry,
  totalTreks,
  regionCount,
  resolvedParams,
  language = 'en',
}) {
  const t = (key) => getTranslation(key, language);
  const slug = translatedCountry.slug || resolvedParams.country;
  const locale = language === 'fr' ? 'fr-FR' : 'en-US';
  const elevation = Number(translatedCountry.topography?.highestElevation);
  const stats = [
    [t('country.stats.trekRoutes'), totalTreks ?? 0, totalTreks > 0 ? '#treks' : null],
    [t('country.stats.regions'), regionCount || 0, regionCount > 0 ? '#regions' : null],
    ...(elevation > 0
      ? [[t('country.stats.maxAltitude'), `${Math.round(elevation).toLocaleString(locale)} m`, '#overview']]
      : []),
  ];

  return (
    <>
      <section
        className="relative min-h-[76vh] w-full overflow-hidden bg-[var(--yh-slate)] sm:min-h-[80vh]"
        itemScope
        itemType="https://schema.org/Place"
      >
        {translatedCountry.image && (
          <div className="absolute inset-0 yh-hero-media">
            <Image
              src={translatedCountry.image}
              alt={`${translatedCountry.name} — ${translatedCountry.shortDescription || translatedCountry.description || 'Trekking destination'}`}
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
            <h1
              className="yh-brand mb-4 text-[clamp(2.5rem,7vw,5.25rem)] font-bold leading-[1.02] tracking-[-0.02em] text-white"
              itemProp="name"
              style={{ textShadow: '0 2px 24px rgb(var(--brand-slate-rgb, 11 18 32) / 0.45)' }}
            >
              {translatedCountry.name}
            </h1>

            <p
              className="mb-8 max-w-2xl text-base leading-relaxed text-[rgba(220,230,239,0.9)] sm:text-lg md:text-xl"
              itemProp="description"
            >
              {translatedCountry.shortDescription || translatedCountry.description}
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href={`/${slug}/treks`} className="yh-cta-primary">
                {t('country.fields.exploreTreks')}
              </Link>
              <Link href={`/${slug}/regions`} className="yh-cta-secondary">
                {t('country.fields.exploreRegions')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-[var(--yh-line)] bg-white" aria-label="Destination facts">
        <ul className="mx-auto grid max-w-7xl grid-cols-3 divide-x divide-[var(--yh-line)] px-0 sm:px-6 lg:px-8">
          {stats.map(([label, value, href]) => {
            const body = (
              <>
                <span className="block text-xl font-semibold tabular-nums text-[var(--yh-ink)] sm:text-2xl">{value}</span>
                <span className="stat-label block text-xs font-medium text-[var(--yh-muted)] sm:text-sm">{label}</span>
              </>
            );
            return (
              <li key={label}>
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
    </>
  );
}
