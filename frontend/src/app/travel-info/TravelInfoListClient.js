'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, BookOpen, MessageCircle, Star } from 'lucide-react';
import CompactAppealingNavbar from '@/app/components/CompactAppealingNavbar';
import Footer from '@/app/components/Footer';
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
  'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold ring-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b2416]';
const chipOn = 'bg-[#3b2416] text-white ring-[#3b2416]';
const chipOff = 'bg-white text-stone-700 ring-stone-200 hover:bg-stone-50 hover:ring-stone-300';

function TopicChip({ href, active, icon: Icon, children, count }) {
  return (
    <Link href={href} scroll={false} aria-current={active ? 'true' : undefined} className={`${chipBase} ${active ? chipOn : chipOff}`}>
      {Icon && <Icon className="h-4 w-4" aria-hidden />}
      {children}
      <span
        className={`rounded-full px-1.5 text-xs font-bold tabular-nums leading-5 ${active ? 'bg-white/20 text-white' : 'bg-[#3b2416]/[0.08] text-[#3b2416]'}`}
      >
        {count}
      </span>
    </Link>
  );
}

function GuideCard({ guide, label }) {
  const { t } = useTranslation();
  const info = categoryInfo(guide.category);
  const Icon = info.icon;
  const image = guide.heroImage?.url;

  return (
    <Link
      href={`/travel-info/${guide.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#e3ba8f]/40 bg-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b2416] focus-visible:ring-offset-2"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-[#f3e4d3]">
        {image ? (
          <Image
            src={image}
            alt={guide.heroImage?.alt || guide.title}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#f6e9db] to-[#ecd2b4]">
            <Icon className="h-12 w-12 text-[#3b2416]/30" strokeWidth={1.5} aria-hidden />
          </div>
        )}
        <span className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm ring-1 ring-white/70 ${info.tone}`}>
          <Icon className="h-3.5 w-3.5" aria-hidden />
          {label(guide.category)}
        </span>
        {guide.featured && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#3b2416] px-2.5 py-1 text-xs font-semibold text-amber-50 shadow-sm">
            <Star className="h-3 w-3 fill-current" aria-hidden />
            {t('travelInfo.list.featured')}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-bold leading-snug text-[#3b2416] transition-colors group-hover:text-amber-700">{guide.title}</h3>
        {guide.shortDescription && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-stone-600">{guide.shortDescription}</p>}
        <div className="mt-auto pt-4">
          <span className="flex items-center gap-1.5 border-t border-stone-100 pt-4 text-sm font-semibold text-amber-700">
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
    <>
      <CompactAppealingNavbar />

      <section className="relative overflow-hidden bg-gradient-to-br from-[#3b2416] via-[#6f3f23] to-[#9c5a32]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(227,186,143,0.28),transparent_55%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-12 text-center sm:px-6 sm:py-16 lg:px-8">
          <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15 backdrop-blur">
            <BookOpen className="h-6 w-6 text-amber-100" aria-hidden />
          </span>
          <h1 className="mx-auto max-w-3xl text-balance text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">{t('travelInfo.list.title')}</h1>
          <p className="mx-auto mt-3 max-w-2xl text-pretty text-base leading-relaxed text-white/80 sm:text-lg">{t('travelInfo.list.subtitle')}</p>
        </div>
      </section>

      <main className="bg-[#fbf5f0]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          {translated.length > 0 && (
            <nav aria-label={t('travelInfo.list.filter')} className="mb-8">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-stone-500">{t('travelInfo.list.filter')}</p>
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
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
              <BookOpen className="mx-auto mb-4 h-10 w-10 text-stone-400" aria-hidden />
              <h2 className="text-xl font-bold text-[#3b2416]">{t('travelInfo.list.emptyTitle')}</h2>
              <p className="mt-2 text-stone-600">{t('travelInfo.list.emptyText')}</p>
              {valid && (
                <Link href="/travel-info" className="mt-5 inline-block text-sm font-semibold text-amber-700 underline">
                  {t('travelInfo.list.clear')}
                </Link>
              )}
            </div>
          ) : (
            <section aria-live="polite">
              <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 className="text-xl font-bold text-[#3b2416] sm:text-2xl">{valid ? label(valid) : t('travelInfo.list.all')}</h2>
                <p className="text-sm text-stone-500">
                  {visible.length} {guideWord(visible.length)}
                  {valid && (
                    <>
                      <span aria-hidden className="mx-2 text-stone-300">
                        |
                      </span>
                      <Link href="/travel-info" scroll={false} className="font-semibold text-amber-700 hover:underline">
                        {t('travelInfo.list.clear')}
                      </Link>
                    </>
                  )}
                </p>
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
                {visible.map((g) => (
                  <GuideCard key={g.id} guide={g} label={label} />
                ))}
              </div>
            </section>
          )}

          <aside className="mt-12 flex flex-col items-start gap-5 rounded-2xl bg-gradient-to-br from-[#3b2416] to-[#6f3f23] p-6 sm:mt-14 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="flex items-start gap-4">
              <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 sm:flex">
                <MessageCircle className="h-5 w-5 text-amber-100" aria-hidden />
              </span>
              <div>
                <h2 className="text-lg font-bold text-white sm:text-xl">{t('travelInfo.list.ctaTitle')}</h2>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-white/75">{t('travelInfo.list.ctaText')}</p>
              </div>
            </div>
            <Link
              href="/contact"
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full bg-amber-100 px-5 py-2.5 text-sm font-bold text-[#3b2416] transition-colors hover:bg-white sm:w-auto"
            >
              {t('travelInfo.list.ctaButton')}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </aside>
        </div>
      </main>

      <Footer />
    </>
  );
}
