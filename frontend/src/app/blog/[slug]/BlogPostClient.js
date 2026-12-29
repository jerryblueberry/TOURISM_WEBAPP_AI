'use client';

import { lazy, Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from '@/components/SiteImage';
import { ArrowRight, Calendar, Check, ChevronDown, Clock, Link2, Mountain, Newspaper, Share2, User } from 'lucide-react';
import Footer from '@/app/components/Footer';
import { useTranslation } from '@/hooks/useTranslation';
import { useLanguage } from '@/app/contexts/LanguageContext';
import { getTranslatedBlog } from '@/lib/translationHelpers/blog';
import { blogCategoryLabel } from '@tourism/shared';
import { formatDate, paragraphs, sectionAnchor, SITE_URL } from '@/lib/blogPublic';

// Below the article, so it loads separately from the text
const TrekMedia = lazy(() => import('@/app/components/TrekMedia'));

const BROWN = 'rgb(var(--brand-ink-rgb, 59 36 22))';
const CARD = { borderColor: 'rgb(var(--brand-tan-rgb, 227 186 143) / 0.4)' };

function Breadcrumb({ title }) {
  const { t } = useTranslation();
  return (
    <nav aria-label="Breadcrumb" className="mb-5 text-sm text-white/75">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <li>
          <Link href="/" className="hover:text-white hover:underline">
            {t('blog.detail.home')}
          </Link>
        </li>
        <li aria-hidden>/</li>
        <li>
          <Link href="/blog" className="hover:text-white hover:underline">
            {t('blog.detail.blog')}
          </Link>
        </li>
        <li aria-hidden>/</li>
        <li className="max-w-[16rem] truncate text-white" aria-current="page">
          {title}
        </li>
      </ol>
    </nav>
  );
}

function ShareBar({ title, slug }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const url = `${SITE_URL}/blog/${slug}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(t('blog.detail.copyLink'), url);
    }
  };
  const btn =
    'inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 ring-1 ring-stone-200 transition-colors hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b2416]';
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 inline-flex items-center gap-1.5 text-sm font-semibold text-stone-500">
        <Share2 className="h-4 w-4" aria-hidden />
        {t('blog.detail.share')}
      </span>
      <button type="button" onClick={copy} className={btn}>
        {copied ? <Check className="h-4 w-4 text-emerald-600" aria-hidden /> : <Link2 className="h-4 w-4" aria-hidden />}
        <span aria-live="polite">{copied ? t('blog.detail.linkCopied') : t('blog.detail.copyLink')}</span>
      </button>
      <a href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`} target="_blank" rel="noopener noreferrer" className={btn}>
        WhatsApp
      </a>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" className={btn}>
        Facebook
      </a>
    </div>
  );
}

function RelatedCard({ post, label, language }) {
  const { t } = useTranslation();
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b2416]"
      style={CARD}
    >
      <div className="relative aspect-[16/9] bg-[#f3e4d3]">
        {post.featuredImage ? (
          <Image src={post.featuredImage} alt={post.featuredImageAlt || post.title} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Newspaper className="h-10 w-10 text-[#3b2416]/30" aria-hidden />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-semibold text-amber-700">{post.category ? label(post.category) : ''}</p>
        <h3 className="mt-1 font-bold leading-snug text-[#3b2416] group-hover:text-amber-700">{post.title}</h3>
        <p className="mt-auto pt-3 text-xs text-stone-500">
          {formatDate(post.publishedAt, language)} · {t('blog.detail.minRead', { minutes: post.readingMinutes || 1 })}
        </p>
      </div>
    </Link>
  );
}

export default function BlogPostClient({ post, related, treks, places, photos = [], photoSettings }) {
  const { language } = useLanguage();
  const { t } = useTranslation();
  const p = useMemo(() => getTranslatedBlog(post, language), [post, language]);
  const relatedPosts = useMemo(() => related.map((r) => getTranslatedBlog(r, language)), [related, language]);

  const label = (value) => {
    const key = `blog.categories.${value}`;
    const text = t(key);
    return text === key ? blogCategoryLabel(value) : text;
  };

  const sections = (p.sections || []).filter((s) => s.heading || s.body || s.bullets?.length || s.image);
  const toc = [
    ...sections.map((s, i) => ({ id: sectionAnchor(s.heading, i), label: s.heading })).filter((x) => x.label),
    ...(photos.length ? [{ id: 'gallery', label: t('blog.detail.gallery') }] : []),
  ];
  const faqs = (p.faqs || []).filter((f) => f.question && f.answer);
  const published = formatDate(p.publishedAt, language);
  const updated = p.updatedAt && p.publishedAt && new Date(p.updatedAt) - new Date(p.publishedAt) > 24 * 3600 * 1000 ? formatDate(p.updatedAt, language) : '';
  const author = p.authorName || t('blog.detail.defaultAuthor');

  return (
    <>

      <header className="relative isolate overflow-hidden bg-[#3b2416]">
        {p.featuredImage && <Image src={p.featuredImage} alt={p.featuredImageAlt || p.title} fill priority sizes="100vw" className="-z-10 object-cover opacity-45" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#2a180d] via-[#3b2416]/70 to-[#3b2416]/40" />
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-14 lg:px-8 [&>*]:max-w-4xl">
          <Breadcrumb title={p.title} />
          {p.category && (
            <Link
              href={`/blog?category=${p.category}`}
              className="mb-4 inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#3b2416] hover:bg-white"
            >
              {label(p.category)}
            </Link>
          )}
          <h1 className="text-balance text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">{p.title}</h1>
          {p.excerpt && <p className="mt-4 max-w-3xl text-pretty text-lg leading-relaxed text-white/90 sm:text-xl">{p.excerpt}</p>}
          <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/80">
            <span className="inline-flex items-center gap-1.5">
              <User className="h-4 w-4" aria-hidden />
              {t('blog.detail.by')} {author}
            </span>
            {published && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4" aria-hidden />
                <time dateTime={post.publishedAt}>{published}</time>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" aria-hidden />
              {t('blog.detail.minRead', { minutes: p.readingMinutes || 1 })}
            </span>
            {updated && (
              <span className="text-white/65">
                {t('blog.detail.updated')} {updated}
              </span>
            )}
          </p>
        </div>
      </header>

      <div className="bg-[#fbf5f0]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-12 lg:px-8">
          <article className="min-w-0">
            {/* Mobile table of contents */}
            {toc.length > 1 && (
              <details className="mb-8 rounded-2xl border bg-white lg:hidden" style={CARD}>
                <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-bold" style={{ color: BROWN }}>
                  {t('blog.detail.onThisPage')}
                  <ChevronDown className="h-4 w-4" aria-hidden />
                </summary>
                <ol className="space-y-1 px-4 pb-4">
                  {toc.map((item) => (
                    <li key={item.id}>
                      <a href={`#${item.id}`} className="block rounded-lg px-2 py-1.5 text-sm font-medium text-stone-700 hover:bg-amber-50">
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ol>
              </details>
            )}

            <div className="space-y-10">
              {sections.map((s, i) => (
                <section key={i} id={sectionAnchor(s.heading, i)} className="scroll-mt-24">
                  {s.heading && <h2 className="mb-4 text-balance text-2xl font-black leading-snug tracking-tight sm:text-3xl" style={{ color: BROWN }}>{s.heading}</h2>}
                  <div className="space-y-4 text-base leading-[1.8] text-stone-700 sm:text-lg">
                    {paragraphs(s.body).map((para, j) => (
                      <p key={j}>{para}</p>
                    ))}
                  </div>
                  {s.bullets?.length > 0 && (
                    <ul className="mt-5 space-y-2.5 text-base leading-relaxed text-stone-700 sm:text-lg">
                      {s.bullets.map((b, j) => (
                        <li key={j} className="flex gap-3">
                          <span className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-amber-600" aria-hidden />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {s.image && (
                    <figure className="mt-6">
                      <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-[#f3e4d3]">
                        <Image src={s.image} alt={s.imageAlt || s.heading || p.title} fill sizes="(min-width: 1024px) 720px, 100vw" className="object-cover" />
                      </div>
                      {s.imageAlt && <figcaption className="mt-2 text-center text-sm text-stone-500">{s.imageAlt}</figcaption>}
                    </figure>
                  )}
                </section>
              ))}
            </div>

            {photos.length > 0 && (
              <section id="gallery" className="mt-12 scroll-mt-24">
                <h2 className="mb-5 text-2xl font-black tracking-tight sm:text-3xl" style={{ color: BROWN }}>
                  {t('blog.detail.gallery')}
                </h2>
                <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-[#f3e4d3]" />}>
                  <TrekMedia images={photos} settings={photoSettings} kind="photos" title={p.title} compact="article" />
                </Suspense>
              </section>
            )}

            {p.tags?.length > 0 && (
              <div className="mt-10 flex flex-wrap items-center gap-2 border-t pt-6" style={CARD}>
                <span className="text-sm font-semibold text-stone-500">{t('blog.detail.tags')}:</span>
                {p.tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {faqs.length > 0 && (
              <section id="faqs" className="mt-12 scroll-mt-24">
                <h2 className="mb-5 text-2xl font-black tracking-tight sm:text-3xl" style={{ color: BROWN }}>
                  {t('blog.detail.faqs')}
                </h2>
                <div className="space-y-3">
                  {faqs.map((f, i) => (
                    <details key={i} className="group rounded-xl border bg-white" style={CARD}>
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 font-semibold text-stone-800">
                        {f.question}
                        <ChevronDown className="h-5 w-5 shrink-0 text-amber-700 transition-transform group-open:rotate-180" aria-hidden />
                      </summary>
                      <p className="whitespace-pre-line px-4 pb-4 leading-relaxed text-stone-700">{f.answer}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}

            {treks.length > 0 && (
              <section className="mt-12">
                <h2 className="mb-5 text-2xl font-black tracking-tight sm:text-3xl" style={{ color: BROWN }}>
                  {t('blog.detail.relatedTreks')}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {treks.map((tr) => (
                    <Link
                      key={tr.id}
                      href={tr.href}
                      className="group flex items-center gap-4 rounded-2xl border bg-white p-3 shadow-sm transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b2416]"
                      style={CARD}
                    >
                      <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-[#f3e4d3]">
                        {tr.image ? (
                          <Image src={tr.image} alt="" fill sizes="96px" className="object-cover" />
                        ) : (
                          <Mountain className="m-auto h-6 w-6 text-[#3b2416]/30" aria-hidden />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold leading-snug text-[#3b2416] group-hover:text-amber-700">{tr.title}</h3>
                        {tr.durationDays && (
                          <p className="mt-0.5 text-xs text-stone-500">
                            {tr.durationDays} {t('blog.detail.days')}
                          </p>
                        )}
                        <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                          {t('blog.detail.viewTrek')}
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {places.length > 0 && (
              <div className="mt-8 flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-stone-500">{t('blog.detail.relatedPlaces')}:</span>
                {places.map((pl) => (
                  <Link key={pl.id} href={pl.href} className="rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-50">
                    {pl.name}
                  </Link>
                ))}
              </div>
            )}

            <div className="mt-10 border-t pt-6" style={CARD}>
              <ShareBar title={p.title} slug={post.slug} />
            </div>
          </article>

          <aside className="hidden lg:block">
            <div className="sticky top-24 space-y-6">
              {toc.length > 1 && (
                <nav aria-label={t('blog.detail.onThisPage')} className="rounded-2xl border bg-white p-5 shadow-sm" style={CARD}>
                  <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-stone-500">{t('blog.detail.onThisPage')}</h2>
                  <ol className="space-y-1">
                    {toc.map((item) => (
                      <li key={item.id}>
                        <a href={`#${item.id}`} className="block rounded-lg px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-amber-50 hover:text-amber-800">
                          {item.label}
                        </a>
                      </li>
                    ))}
                    {faqs.length > 0 && (
                      <li>
                        <a href="#faqs" className="block rounded-lg px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-amber-50 hover:text-amber-800">
                          {t('blog.detail.faqs')}
                        </a>
                      </li>
                    )}
                  </ol>
                </nav>
              )}
              <div className="rounded-2xl p-6 text-white shadow-lg" style={{ background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 100%)' }}>
                <h2 className="text-lg font-bold">{t('blog.detail.needHelp')}</h2>
                <p className="mt-2 text-sm leading-relaxed text-white/85">{t('blog.detail.needHelpText')}</p>
                <Link href="/contact" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold hover:bg-amber-50" style={{ color: BROWN }}>
                  {t('blog.detail.contactUs')}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </div>
          </aside>
        </div>

        {relatedPosts.length > 0 && (
          <section className="border-t bg-white/60" style={CARD}>
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
              <div className="mb-6 flex items-end justify-between gap-4">
                <h2 className="text-2xl font-black tracking-tight sm:text-3xl" style={{ color: BROWN }}>
                  {t('blog.detail.relatedPosts')}
                </h2>
                <Link href="/blog" className="shrink-0 text-sm font-semibold text-amber-700 hover:underline">
                  {t('blog.detail.allPosts')}
                </Link>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {relatedPosts.map((r) => (
                  <RelatedCard key={r.id} post={r} label={label} language={language} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Mobile call to action (the sidebar one is desktop only) */}
        <div className="px-4 pb-10 lg:hidden">
          <div className="rounded-2xl p-6 text-white" style={{ background: 'linear-gradient(135deg, rgb(var(--brand-ink-rgb, 59 36 22)) 0%, rgb(var(--brand-primary-rgb, 111 63 35)) 100%)' }}>
            <h2 className="text-lg font-bold">{t('blog.detail.needHelp')}</h2>
            <p className="mt-2 text-sm text-white/85">{t('blog.detail.needHelpText')}</p>
            <Link href="/contact" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold" style={{ color: BROWN }}>
              {t('blog.detail.contactUs')}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </>
  );
}
