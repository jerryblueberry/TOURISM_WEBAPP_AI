'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import Image from '@/components/SiteImage';
import { ArrowRight, AlertCircle, CheckCircle2, ChevronDown, ExternalLink, FileText, Globe, ListChecks, Calendar, ClipboardList } from 'lucide-react';
import GalleryDisplay from '@/app/components/GalleryDisplay';
import { useTranslation } from '@/hooks/useTranslation';
import { useLanguage } from '@/app/contexts/LanguageContext';
import { getTranslatedTravelInfo } from '@/lib/translationHelpers/travelInfo';
import { getTranslatedField } from '@/lib/translationHelpers';
import { categoryInfo } from '@/lib/travelInfoCategories';

const Prose = ({ children, className = '' }) =>
  children ? <p className={`whitespace-pre-line leading-relaxed text-[var(--yh-ink-muted)] ${className}`}>{children}</p> : null;

function Card({ id, icon: Icon, title, children }) {
  return (
    <section id={id} className="scroll-mt-28 rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white p-6 sm:p-7">
      {title && (
        <h2 className="yh-brand mb-4 flex items-center gap-2.5 text-xl font-bold text-[var(--yh-ink)] sm:text-2xl">
          {Icon && <Icon className="h-5 w-5 shrink-0 text-[var(--yh-copper)]" aria-hidden />}
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

const Bullets = ({ items, icon: Icon = CheckCircle2, iconClass = 'text-[var(--yh-copper)]' }) =>
  items?.length ? (
    <ul className="space-y-2.5">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2.5 text-[var(--yh-ink-muted)]">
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
    <div className="bg-[var(--yh-snow)]">
      <section className="relative overflow-hidden bg-[var(--yh-slate)]">
        {g.heroImage?.url ? (
          <>
            <Image src={g.heroImage.url} alt={g.heroImage.alt || g.title} fill priority sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-b from-[var(--yh-slate)]/55 to-[var(--yh-slate)]/80" />
          </>
        ) : null}
        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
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
              className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-[var(--yh-radius-md)] border border-white/30 bg-white/10 px-3.5 text-sm font-semibold text-white hover:bg-white/20"
            >
              <CategoryIcon className="h-4 w-4" aria-hidden />
              {label(g.category)}
            </Link>
            <h1 className="yh-brand text-4xl font-bold leading-tight text-white sm:text-5xl">{g.title}</h1>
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

      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-3 lg:px-8 lg:py-10">
        <div className="space-y-5 lg:col-span-2">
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
                  <div className="rounded-[var(--yh-radius-md)] border border-[var(--yh-copper)]/25 bg-[var(--yh-copper-soft)] p-5">
                    <h3 className="mb-3 flex items-center gap-2 font-semibold text-[var(--yh-copper-deep)]">
                      <AlertCircle className="h-5 w-5" aria-hidden />
                      {t('travelInfo.detail.importantNotes')}
                    </h3>
                    <Bullets items={practical.importantNotes} icon={AlertCircle} iconClass="text-[var(--yh-copper)]" />
                  </div>
                )}
                {practical.requirements?.length > 0 && (
                  <div>
                    <h3 className="mb-3 flex items-center gap-2 font-semibold text-[var(--yh-ink)]">
                      <ListChecks className="h-5 w-5 text-[var(--yh-copper)]" aria-hidden />
                      {t('travelInfo.detail.requirements')}
                    </h3>
                    <Bullets items={practical.requirements} />
                  </div>
                )}
                {practical.documents?.length > 0 && (
                  <div>
                    <h3 className="mb-3 flex items-center gap-2 font-semibold text-[var(--yh-ink)]">
                      <FileText className="h-5 w-5 text-[var(--yh-copper)]" aria-hidden />
                      {t('travelInfo.detail.documents')}
                    </h3>
                    <Bullets items={practical.documents} />
                  </div>
                )}
                {practical.costs?.length > 0 && (
                  <div>
                    <h3 className="mb-3 font-semibold text-[var(--yh-ink)]">{t('travelInfo.detail.costs')}</h3>
                    <dl className="divide-y divide-[var(--yh-line)] rounded-[var(--yh-radius-md)] border border-[var(--yh-line)]">
                      {practical.costs.map((c, i) => (
                        <div key={i} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3">
                          <div className="min-w-0">
                            <dt className="font-medium text-[var(--yh-ink)]">{c.label}</dt>
                            {c.note && <dd className="text-sm text-[var(--yh-muted)]">{c.note}</dd>}
                          </div>
                          {c.amount && <span className="font-bold tabular-nums text-[var(--yh-ink)]">{c.amount}</span>}
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
                {g.links?.length > 0 && (
                  <div>
                    <h3 className="mb-3 font-semibold text-[var(--yh-ink)]">{t('travelInfo.detail.usefulLinks')}</h3>
                    <ul className="space-y-2">
                      {g.links
                        .filter((l) => l.url)
                        .map((l, i) => (
                          <li key={i}>
                            <a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-medium text-[var(--yh-copper-deep)] hover:underline">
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
                    <h3 className="mb-3 flex items-center gap-2 font-semibold text-[var(--yh-ink)]">
                      <Globe className="h-5 w-5 text-[var(--yh-copper)]" aria-hidden />
                      {t('travelInfo.detail.appliesTo')}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {countries.map((c) => (
                        <Link
                          key={c.id}
                          href={`/${c.slug}`}
                          className="rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] bg-[var(--yh-snow)] px-3.5 py-1.5 text-sm font-semibold text-[var(--yh-ink)] hover:bg-white"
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
                  <details key={i} className="group rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] bg-[var(--yh-snow)] open:bg-white">
                    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 font-semibold text-[var(--yh-ink)]">
                      {f.question}
                      <ChevronDown className="h-5 w-5 shrink-0 text-[var(--yh-copper)] transition-transform group-open:rotate-180" aria-hidden />
                    </summary>
                    <p className="whitespace-pre-line px-4 pb-4 leading-relaxed text-[var(--yh-ink-muted)]">{f.answer}</p>
                  </details>
                ))}
              </div>
            </Card>
          )}
        </div>

        <aside className="space-y-5">
          <div className="space-y-5 lg:sticky lg:top-24">
            {toc.length > 1 && (
              <nav aria-label={t('travelInfo.detail.onThisPage')} className="rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white p-5">
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[var(--yh-muted)]">{t('travelInfo.detail.onThisPage')}</h3>
                <ul className="space-y-1">
                  {toc.map((item) => (
                    <li key={item.id}>
                      <a href={`#${item.id}`} className="block rounded-[var(--yh-radius-sm)] px-3 py-1.5 text-sm font-medium text-[var(--yh-ink-muted)] hover:bg-[var(--yh-copper-soft)] hover:text-[var(--yh-copper-deep)]">
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            {relatedTranslated.length > 0 && (
              <div className="rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white p-5">
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[var(--yh-muted)]">{t('travelInfo.detail.relatedGuides')}</h3>
                <ul className="space-y-1">
                  {relatedTranslated.map((r) => {
                    const Icon = categoryInfo(r.category).icon;
                    return (
                      <li key={r.id}>
                        <Link href={`/travel-info/${r.slug}`} className="flex items-start gap-3 rounded-[var(--yh-radius-md)] p-2.5 hover:bg-[var(--yh-snow)]">
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--yh-radius-sm)] bg-[var(--yh-copper-soft)] text-[var(--yh-copper-deep)]">
                            <Icon className="h-4 w-4" aria-hidden />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold text-[var(--yh-ink)]">{r.title}</span>
                            {r.shortDescription && <span className="mt-0.5 line-clamp-2 block text-xs text-[var(--yh-muted)]">{r.shortDescription}</span>}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <div className="rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white p-6">
              <h3 className="yh-brand text-lg font-bold text-[var(--yh-ink)]">{t('travelInfo.detail.needHelp')}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--yh-ink-muted)]">{t('travelInfo.detail.needHelpText')}</p>
              <Link href="/contact" className="yh-cta-primary mt-4 min-h-11">
                {t('travelInfo.detail.contactUs')}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
