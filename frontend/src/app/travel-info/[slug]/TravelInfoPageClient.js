'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, AlertCircle, CheckCircle2, ChevronDown, ExternalLink, FileText, Globe, ListChecks, Calendar, ClipboardList } from 'lucide-react';
import CompactAppealingNavbar from '@/app/components/CompactAppealingNavbar';
import Footer from '@/app/components/Footer';
import GalleryDisplay from '@/app/components/GalleryDisplay';
import { useTranslation } from '@/hooks/useTranslation';
import { useLanguage } from '@/app/contexts/LanguageContext';
import { getTranslatedTravelInfo } from '@/lib/translationHelpers/travelInfo';
import { getTranslatedField } from '@/lib/translationHelpers';
import { categoryInfo } from '@/lib/travelInfoCategories';

const BROWN = 'rgb(var(--brand-ink-rgb, 59 36 22))';
const CARD = { borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)' };

/** Plain text with line breaks preserved (no HTML is ever injected). */
const Prose = ({ children, className = '' }) =>
  children ? <p className={`whitespace-pre-line leading-relaxed text-stone-700 ${className}`}>{children}</p> : null;

function Card({ id, icon: Icon, title, children, tone = 'bg-white' }) {
  return (
    <section id={id} className={`scroll-mt-28 rounded-2xl border p-6 shadow-sm sm:p-7 ${tone}`} style={CARD}>
      {title && (
        <h2 className="mb-4 flex items-center gap-2.5 text-xl font-bold sm:text-2xl" style={{ color: BROWN }}>
          {Icon && <Icon className="h-5 w-5 shrink-0 text-amber-700" aria-hidden />}
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

const Bullets = ({ items, icon: Icon = CheckCircle2, iconClass = 'text-emerald-600' }) =>
  items?.length ? (
    <ul className="space-y-2.5">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2.5 text-stone-700">
          <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconClass}`} aria-hidden />
          <span className="whitespace-pre-line leading-relaxed">{item}</span>
        </li>
      ))}
    </ul>
  ) : null;

const slugId = (prefix, i) => `${prefix}-${i + 1}`;

export default function TravelInfoPageClient({ guide, related, countries, gallery }) {
  const { language } = useLanguage();
  const { t } = useTranslation();
  const g = useMemo(() => getTranslatedTravelInfo(guide, language), [guide, language]);
  const info = categoryInfo(g.category);
  const CategoryIcon = info.icon;

  const label = (value) => {
    const key = `travelInfo.categories.${value}`;
    const text = t(key);
    return text === key ? categoryInfo(value).label : text;
  };

  const practical = g.practicalInfo || {};
  const hasPractical = Boolean(
    practical.importantNotes?.length || practical.requirements?.length || practical.documents?.length || practical.costs?.length || g.links?.length || countries.length
  );
  const sections = g.sections || [];
  const faqs = (g.faqs || []).filter((f) => f.question || f.answer);

  const toc = [
    ...(sections.length ? sections.map((s, i) => ({ id: slugId('section', i), label: s.title })).filter((x) => x.label) : []),
    ...(hasPractical ? [{ id: 'practical', label: t('travelInfo.detail.practicalInfo') }] : []),
    ...(gallery?.images?.length ? [{ id: 'gallery', label: t('travelInfo.detail.gallery') }] : []),
    ...(faqs.length ? [{ id: 'faqs', label: t('travelInfo.detail.faqs') }] : []),
  ];

  const relatedTranslated = useMemo(() => related.map((r) => getTranslatedTravelInfo(r, language)), [related, language]);
  const updated = guide.updatedAt
    ? new Date(guide.updatedAt).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : '';

  return (
    <>
      <CompactAppealingNavbar />

      {/* Hero */}
      <section className="relative overflow-hidden bg-stone-900">
        {g.heroImage?.url ? (
          <>
            <Image src={g.heroImage.url} alt={g.heroImage.alt || g.title} fill priority sizes="100vw" className="object-cover" />
            <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgb(var(--brand-ink-rgb, 59 36 22) / 0.55) 0%, rgb(var(--brand-ink-rgb, 59 36 22) / 0.75) 100%)' }} />
          </>
        ) : (
          <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 60%, rgb(var(--brand-accent-rgb, 156 90 50)) 100%)' }} />
        )}
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-white/80">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="hover:text-white">
                  {t('travelInfo.detail.home')}
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link href="/travel-info" className="hover:text-white">
                  {t('travelInfo.detail.travelInfo')}
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li className="max-w-[16rem] truncate font-medium text-white">{g.title}</li>
            </ol>
          </nav>
          <div className="max-w-3xl">
            <Link
              href={`/travel-info?category=${g.category}`}
              className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white backdrop-blur hover:bg-white/20"
            >
              <CategoryIcon className="h-4 w-4" aria-hidden />
              {label(g.category)}
            </Link>
            <h1 className="text-4xl font-black leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">{g.title}</h1>
            {g.shortDescription && <p className="mt-5 text-lg leading-relaxed text-white/90 sm:text-xl">{g.shortDescription}</p>}
            {updated && (
              <p className="mt-6 inline-flex items-center gap-2 text-sm text-white/75">
                <Calendar className="h-4 w-4" aria-hidden />
                {t('travelInfo.detail.lastUpdated')}: {updated}
              </p>
            )}
          </div>
        </div>
      </section>

      <div style={{ background: 'rgb(var(--brand-cream-rgb, 251 245 240))' }}>
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 lg:grid-cols-3 lg:px-8 lg:py-12">
          {/* Main column */}
          <div className="space-y-6 lg:col-span-2">
            {g.description && (
              <Card title={t('travelInfo.detail.introduction')}>
                <Prose className="text-base sm:text-lg">{g.description}</Prose>
              </Card>
            )}

            {sections.map((s, i) => (
              <Card key={i} id={slugId('section', i)} title={s.title}>
                <Prose>{s.content}</Prose>
                {s.bullets?.length > 0 && (
                  <div className={s.content ? 'mt-4' : ''}>
                    <Bullets items={s.bullets} />
                  </div>
                )}
              </Card>
            ))}

            {hasPractical && (
              <Card id="practical" icon={ClipboardList} title={t('travelInfo.detail.practicalInfo')}>
                <div className="space-y-6">
                  {practical.importantNotes?.length > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
                      <h3 className="mb-3 flex items-center gap-2 font-semibold text-amber-900">
                        <AlertCircle className="h-5 w-5" aria-hidden />
                        {t('travelInfo.detail.importantNotes')}
                      </h3>
                      <Bullets items={practical.importantNotes} icon={AlertCircle} iconClass="text-amber-600" />
                    </div>
                  )}
                  {practical.requirements?.length > 0 && (
                    <div>
                      <h3 className="mb-3 flex items-center gap-2 font-semibold" style={{ color: BROWN }}>
                        <ListChecks className="h-5 w-5 text-amber-700" aria-hidden />
                        {t('travelInfo.detail.requirements')}
                      </h3>
                      <Bullets items={practical.requirements} />
                    </div>
                  )}
                  {practical.documents?.length > 0 && (
                    <div>
                      <h3 className="mb-3 flex items-center gap-2 font-semibold" style={{ color: BROWN }}>
                        <FileText className="h-5 w-5 text-amber-700" aria-hidden />
                        {t('travelInfo.detail.documents')}
                      </h3>
                      <Bullets items={practical.documents} />
                    </div>
                  )}
                  {practical.costs?.length > 0 && (
                    <div>
                      <h3 className="mb-3 font-semibold" style={{ color: BROWN }}>
                        {t('travelInfo.detail.costs')}
                      </h3>
                      <dl className="divide-y rounded-xl border" style={CARD}>
                        {practical.costs.map((c, i) => (
                          <div key={i} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3">
                            <div className="min-w-0">
                              <dt className="font-medium text-stone-800">{c.label}</dt>
                              {c.note && <dd className="text-sm text-stone-500">{c.note}</dd>}
                            </div>
                            {c.amount && <span className="font-bold tabular-nums" style={{ color: BROWN }}>{c.amount}</span>}
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                  {g.links?.length > 0 && (
                    <div>
                      <h3 className="mb-3 font-semibold" style={{ color: BROWN }}>
                        {t('travelInfo.detail.usefulLinks')}
                      </h3>
                      <ul className="space-y-2">
                        {g.links
                          .filter((l) => l.url)
                          .map((l, i) => (
                            <li key={i}>
                              <a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-medium text-amber-700 hover:underline">
                                <ExternalLink className="h-4 w-4" aria-hidden />
                                {l.label || l.url}
                              </a>
                            </li>
                          ))}
                      </ul>
                    </div>
                  )}
                  {countries.length > 0 && (
                    <div>
                      <h3 className="mb-3 flex items-center gap-2 font-semibold" style={{ color: BROWN }}>
                        <Globe className="h-5 w-5 text-amber-700" aria-hidden />
                        {t('travelInfo.detail.appliesTo')}
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {countries.map((c) => (
                          <Link
                            key={c.id}
                            href={`/${c.slug}`}
                            className="rounded-full bg-amber-50 px-3.5 py-1.5 text-sm font-semibold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
                          >
                            {getTranslatedField(c, language, 'name') || c.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            )}

            {gallery?.images?.length > 0 && (
              <Card id="gallery" title={t('travelInfo.detail.gallery')}>
                <GalleryDisplay
                  images={gallery.images}
                  title={g.title}
                  layout={gallery.settings?.layout || 'grid'}
                  showCaptions={gallery.settings?.showCaptions !== false}
                  showThumbnails={gallery.settings?.showThumbnails !== false}
                  autoPlay={gallery.settings?.autoPlay || false}
                />
              </Card>
            )}

            {faqs.length > 0 && (
              <Card id="faqs" title={t('travelInfo.detail.faqs')}>
                <div className="space-y-3">
                  {faqs.map((f, i) => (
                    <details key={i} className="group rounded-xl border bg-stone-50/60 open:bg-white" style={CARD}>
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 font-semibold text-stone-800">
                        {f.question}
                        <ChevronDown className="h-5 w-5 shrink-0 text-amber-700 transition-transform group-open:rotate-180" aria-hidden />
                      </summary>
                      <p className="whitespace-pre-line px-4 pb-4 leading-relaxed text-stone-700">{f.answer}</p>
                    </details>
                  ))}
                </div>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <aside className="space-y-6">
            <div className="space-y-6 lg:sticky lg:top-24">
              {toc.length > 1 && (
                <nav aria-label={t('travelInfo.detail.onThisPage')} className="rounded-2xl border bg-white p-5 shadow-sm" style={CARD}>
                  <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-stone-500">{t('travelInfo.detail.onThisPage')}</h3>
                  <ul className="space-y-1">
                    {toc.map((item) => (
                      <li key={item.id}>
                        <a href={`#${item.id}`} className="block rounded-lg px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-amber-50 hover:text-amber-800">
                          {item.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              )}

              {relatedTranslated.length > 0 && (
                <div className="rounded-2xl border bg-white p-5 shadow-sm" style={CARD}>
                  <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-stone-500">{t('travelInfo.detail.relatedGuides')}</h3>
                  <ul className="space-y-1">
                    {relatedTranslated.map((r) => {
                      const Icon = categoryInfo(r.category).icon;
                      return (
                        <li key={r.id}>
                          <Link href={`/travel-info/${r.slug}`} className="flex items-start gap-3 rounded-lg p-2.5 hover:bg-amber-50">
                            <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${categoryInfo(r.category).tone}`}>
                              <Icon className="h-4 w-4" aria-hidden />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold text-stone-800">{r.title}</span>
                              {r.shortDescription && <span className="mt-0.5 line-clamp-2 block text-xs text-stone-500">{r.shortDescription}</span>}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              <div className="rounded-2xl p-6 text-white shadow-lg" style={{ background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 100%)' }}>
                <h3 className="text-lg font-bold">{t('travelInfo.detail.needHelp')}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/85">{t('travelInfo.detail.needHelpText')}</p>
                <Link
                  href="/contact"
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold hover:bg-amber-50"
                  style={{ color: BROWN }}
                >
                  {t('travelInfo.detail.contactUs')}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <Footer />
    </>
  );
}
