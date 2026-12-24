'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import Image from '@/components/SiteImage';
import { ArrowRight, BookOpen, MessageCircle, Star } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useLanguage } from '@/app/contexts/LanguageContext';
import { getTranslatedTravelInfo } from '@/lib/translationHelpers/travelInfo';
import { TRAVEL_INFO_CATEGORIES, categoryInfo } from '@/lib/travelInfoCategories';

const CATEGORY_ORDER = Object.fromEntries(TRAVEL_INFO_CATEGORIES.map((c, i) => [c.value, i]));

/** Category label in the visitor's language (falls back to English). */
function useCategoryLabel() {
  const { t } = useTranslation();
  return (value) => {
    const key = `travelInfo.categories.${value}`;
    const label = t(key);
    return label === key ? categoryInfo(value).label : label;
  };
}

const chipBase =
  'inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--yh-radius-md)] border px-3.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yh-copper)]';
const chipOn = 'border-[var(--yh-slate)] bg-[var(--yh-slate)] text-white';
const chipOff = 'border-[var(--yh-line)] bg-white text-[var(--yh-ink)] hover:bg-[var(--yh-snow)]';

function TopicChip({ href, active, icon: Icon, children, count }) {
  return (
    <Link href={href} scroll={false} aria-current={active ? 'true' : undefined} className={`${chipBase} ${active ? chipOn : chipOff}`}>
      {Icon && <Icon className="h-4 w-4" aria-hidden />}
      {children}
      <span
        className={`rounded-full px-1.5 text-xs font-bold tabular-nums leading-5 ${active ? 'bg-white/20 text-white' : 'bg-[var(--yh-copper-soft)] text-[var(--yh-copper-deep)]'}`}
      >
        {count}
      </span>
    </Link>
  );
}

function GuideCard({ guide, label, priority = false }) {
  const { t } = useTranslation();
  const info = categoryInfo(guide.category);
  const Icon = info.icon;
  const image = guide.heroImage?.url;

  return (
    <Link
      href={`/travel-info/${guide.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yh-copper)] focus-visible:ring-offset-2"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-[var(--yh-mist)]">
        {image ? (
          <Image
            src={image}
            alt={guide.heroImage?.alt || guide.title}
            fill
            priority={priority}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[var(--yh-mist)]">
            <Icon className="h-12 w-12 text-[var(--yh-muted)]" strokeWidth={1.5} aria-hidden />
          </div>
        )}
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-[var(--yh-radius-sm)] bg-white/95 px-2.5 py-1 text-xs font-semibold text-[var(--yh-ink)]">
          <Icon className="h-3.5 w-3.5" aria-hidden />
          {label(guide.category)}
        </span>
        {guide.featured && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-[var(--yh-radius-sm)] bg-[var(--yh-slate)] px-2.5 py-1 text-xs font-semibold text-white">
            <Star className="h-3 w-3 fill-current" aria-hidden />
            {t('travelInfo.list.featured')}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="yh-brand text-lg font-bold leading-snug text-[var(--yh-ink)] transition-colors group-hover:text-[var(--yh-copper-deep)]">{guide.title}</h3>
        {guide.shortDescription && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--yh-ink-muted)]">{guide.shortDescription}</p>}
        <div className="mt-auto pt-4">
          <span className="flex items-center gap-1.5 border-t border-[var(--yh-line)] pt-4 text-sm font-semibold text-[var(--yh-copper-deep)]">
            {t('travelInfo.list.read')}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function TravelInfoListClient({ guides, activeCategory }) {
  const { language } = useLanguage();
  const { t } = useTranslation();
  const label = useCategoryLabel();

  const translated = useMemo(() => guides.map((g) => getTranslatedTravelInfo(g, language)), [guides, language]);
  const counts = useMemo(() => {
    const map = {};
    for (const g of translated) map[g.category || 'general'] = (map[g.category || 'general'] || 0) + 1;
    return map;
  }, [translated]);

  const topics = TRAVEL_INFO_CATEGORIES.filter((c) => counts[c.value]);
  const valid = activeCategory && counts[activeCategory] ? activeCategory : '';

  // One flat grid: featured first, then topic order, then the admin order the API already applied.
  const visible = useMemo(() => {
    const list = valid ? translated.filter((g) => (g.category || 'general') === valid) : translated;
    return list
      .map((g, i) => ({ g, i }))
      .sort(
        (a, b) =>
          Number(b.g.featured) - Number(a.g.featured) ||
          (CATEGORY_ORDER[a.g.category] ?? 99) - (CATEGORY_ORDER[b.g.category] ?? 99) ||
          a.i - b.i
      )
      .map(({ g }) => g);
  }, [translated, valid]);

  const guideWord = (n) => (n === 1 ? t('travelInfo.list.guide') : t('travelInfo.list.guides'));

  return (
    <div className="bg-[var(--yh-snow)]">
      <section className="border-b border-[var(--yh-line)] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper)]">{t('travelInfo.list.filter')}</p>
          <h1 className="yh-brand mt-3 max-w-3xl text-4xl font-bold leading-tight text-[var(--yh-ink)] sm:text-5xl">{t('travelInfo.list.title')}</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--yh-ink-muted)] sm:text-lg">{t('travelInfo.list.subtitle')}</p>
        </div>
      </section>

      <main>
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          {translated.length > 0 && (
            <nav aria-label={t('travelInfo.list.filter')} className="mb-8">
              {/* One scrolling row on phones (18 topics would wrap into a wall), wrapping from sm up. */}
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
                <TopicChip href="/travel-info" active={!valid} count={translated.length}>
                  {t('travelInfo.list.all')}
                </TopicChip>
                {topics.map((c) => (
                  <TopicChip key={c.value} href={`/travel-info?category=${c.value}`} active={valid === c.value} icon={c.icon} count={counts[c.value]}>
                    {label(c.value)}
                  </TopicChip>
                ))}
              </div>
            </nav>
          )}

          {visible.length === 0 ? (
            <div className="rounded-[var(--yh-radius-lg)] border border-dashed border-[var(--yh-line)] bg-white px-6 py-16 text-center">
              <BookOpen className="mx-auto mb-4 h-10 w-10 text-[var(--yh-muted)]" aria-hidden />
              <h2 className="yh-brand text-xl font-bold text-[var(--yh-ink)]">{t('travelInfo.list.emptyTitle')}</h2>
              <p className="mt-2 text-[var(--yh-ink-muted)]">{t('travelInfo.list.emptyText')}</p>
              {valid && (
                <Link href="/travel-info" className="mt-5 inline-block text-sm font-semibold text-[var(--yh-copper-deep)] underline">
                  {t('travelInfo.list.clear')}
                </Link>
              )}
            </div>
          ) : (
            <section aria-live="polite">
              <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 className="yh-brand text-xl font-bold text-[var(--yh-ink)] sm:text-2xl">{valid ? label(valid) : t('travelInfo.list.all')}</h2>
                <p className="text-sm text-[var(--yh-muted)]">
                  {visible.length} {guideWord(visible.length)}
                  {valid && (
                    <>
                      <span aria-hidden className="mx-2 text-[var(--yh-mist-deep)]">
                        |
                      </span>
                      <Link href="/travel-info" scroll={false} className="font-semibold text-[var(--yh-copper-deep)] hover:underline">
                        {t('travelInfo.list.clear')}
                      </Link>
                    </>
                  )}
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visible.map((g, index) => (
                  <GuideCard key={g.id} guide={g} label={label} priority={index < 3} />
                ))}
              </div>
            </section>
          )}

          <aside className="mt-12 flex flex-col items-start gap-5 rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-[var(--yh-radius-md)] bg-[var(--yh-copper-soft)] text-[var(--yh-copper-deep)] sm:flex">
                <MessageCircle className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <h2 className="yh-brand text-lg font-bold text-[var(--yh-ink)] sm:text-xl">{t('travelInfo.list.ctaTitle')}</h2>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-[var(--yh-ink-muted)]">{t('travelInfo.list.ctaText')}</p>
              </div>
            </div>
            <Link href="/contact" className="yh-cta-primary min-h-11 w-full sm:w-auto">
              {t('travelInfo.list.ctaButton')}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </aside>
        </div>
      </main>
    </div>
  );
}
