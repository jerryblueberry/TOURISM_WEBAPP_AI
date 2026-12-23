'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ChevronLeft, ChevronRight, Clock, MessageCircle, Newspaper, Star } from 'lucide-react';
import CompactAppealingNavbar from '@/app/components/CompactAppealingNavbar';
import Footer from '@/app/components/Footer';
import { useTranslation } from '@/hooks/useTranslation';
import { useLanguage } from '@/app/contexts/LanguageContext';
import { getTranslatedBlog } from '@/lib/translationHelpers/blog';
import { blogCategoryLabel } from '@tourism/shared';
import { formatDate } from '@/lib/blogPublic';

const chipBase =
  'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold ring-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b2416]';
const chipOn = 'bg-[#3b2416] text-white ring-[#3b2416]';
const chipOff = 'bg-white text-stone-700 ring-stone-200 hover:bg-stone-50 hover:ring-stone-300';

const listHref = (category, page) => {
  const q = new URLSearchParams();
  if (category) q.set('category', category);
  if (page > 1) q.set('page', String(page));
  const s = q.toString();
  return s ? `/blog?${s}` : '/blog';
};

function TopicChip({ href, active, children, count }) {
  return (
    <Link href={href} scroll={false} aria-current={active ? 'true' : undefined} className={`${chipBase} ${active ? chipOn : chipOff}`}>
      {children}
      <span className={`rounded-full px-1.5 text-xs font-bold tabular-nums leading-5 ${active ? 'bg-white/20 text-white' : 'bg-[#3b2416]/[0.08] text-[#3b2416]'}`}>{count}</span>
    </Link>
  );
}

/** Category label in the visitor's language (falls back to the English name). */
function useCategoryLabel() {
  const { t } = useTranslation();
  return (value) => {
    const key = `blog.categories.${value}`;
    const label = t(key);
    return label === key ? blogCategoryLabel(value) : label;
  };
}

function PostImage({ post, priority = false, sizes }) {
  return post.featuredImage ? (
    <Image
      src={post.featuredImage}
      alt={post.featuredImageAlt || post.title}
      fill
      priority={priority}
      sizes={sizes}
      className="object-cover transition-transform duration-500 group-hover:scale-105"
    />
  ) : (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#f6e9db] to-[#ecd2b4]">
      <Newspaper className="h-12 w-12 text-[#3b2416]/30" strokeWidth={1.5} aria-hidden />
    </div>
  );
}

function Meta({ post, language }) {
  const { t } = useTranslation();
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
      {post.publishedAt && <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, language)}</time>}
      <span className="inline-flex items-center gap-1">
        <Clock className="h-3.5 w-3.5" aria-hidden />
        {t('blog.list.minRead', { minutes: post.readingMinutes || 1 })}
      </span>
    </p>
  );
}

function PostCard({ post, label, language }) {
  const { t } = useTranslation();
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#e3ba8f]/40 bg-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b2416] focus-visible:ring-offset-2"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-[#f3e4d3]">
        <PostImage post={post} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
        {post.category && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#3b2416] shadow-sm">{label(post.category)}</span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <Meta post={post} language={language} />
        <h3 className="mt-2 text-lg font-bold leading-snug text-[#3b2416] transition-colors group-hover:text-amber-700">{post.title}</h3>
        {post.excerpt && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-stone-600">{post.excerpt}</p>}
        <div className="mt-auto pt-4">
          <span className="flex items-center gap-1.5 border-t border-stone-100 pt-4 text-sm font-semibold text-amber-700">
            {t('blog.list.readMore')}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  );
}

function FeaturedCard({ post, label, language }) {
  const { t } = useTranslation();
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group mb-10 grid overflow-hidden rounded-3xl border border-[#e3ba8f]/40 bg-white shadow-sm transition hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b2416] focus-visible:ring-offset-2 lg:grid-cols-2"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-[#f3e4d3] lg:aspect-auto lg:min-h-[22rem]">
        <PostImage post={post} priority sizes="(min-width: 1024px) 50vw, 100vw" />
      </div>
      <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
        <p className="mb-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#3b2416] px-2.5 py-1 text-xs font-semibold text-amber-50">
            <Star className="h-3 w-3 fill-current" aria-hidden />
            {t('blog.list.featured')}
          </span>
          {post.category && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">{label(post.category)}</span>}
        </p>
        <h2 className="text-balance text-2xl font-black leading-tight tracking-tight text-[#3b2416] transition-colors group-hover:text-amber-700 sm:text-3xl">{post.title}</h2>
        {post.excerpt && <p className="mt-3 line-clamp-4 text-base leading-relaxed text-stone-600">{post.excerpt}</p>}
        <div className="mt-4">
          <Meta post={post} language={language} />
        </div>
        <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-amber-700">
          {t('blog.list.readMore')}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
        </span>
      </div>
    </Link>
  );
}

function Pagination({ page, pageCount, category }) {
  const { t } = useTranslation();
  if (pageCount <= 1) return null;
  const btn = 'inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold ring-1 transition-colors';
  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-between gap-3">
      {page > 1 ? (
        <Link href={listHref(category, page - 1)} rel="prev" className={`${btn} bg-white text-[#3b2416] ring-stone-200 hover:bg-stone-50`}>
          <ChevronLeft className="h-4 w-4" aria-hidden />
          {t('blog.list.prev')}
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm tabular-nums text-stone-500">
        {page} / {pageCount}
      </span>
      {page < pageCount ? (
        <Link href={listHref(category, page + 1)} rel="next" className={`${btn} bg-[#3b2416] text-white ring-[#3b2416] hover:bg-[#4d3020]`}>
          {t('blog.list.next')}
          <ChevronRight className="h-4 w-4" aria-hidden />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

export default function BlogListClient({ posts, featured, total, page, pageSize, category, categories }) {
  const { language } = useLanguage();
  const { t } = useTranslation();
  const label = useCategoryLabel();

  const list = useMemo(() => posts.map((p) => getTranslatedBlog(p, language)), [posts, language]);
  const hero = useMemo(() => (featured ? getTranslatedBlog(featured, language) : null), [featured, language]);
  const allCount = categories.reduce((n, c) => n + c.count, 0);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);

  return (
    <>
      <CompactAppealingNavbar />

      <section className="relative overflow-hidden bg-gradient-to-br from-[#3b2416] via-[#6f3f23] to-[#9c5a32]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(227,186,143,0.28),transparent_55%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-12 text-center sm:px-6 sm:py-16 lg:px-8">
          <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15 backdrop-blur">
            <Newspaper className="h-6 w-6 text-amber-100" aria-hidden />
          </span>
          <h1 className="mx-auto max-w-3xl text-balance text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">{t('blog.list.title')}</h1>
          <p className="mx-auto mt-3 max-w-2xl text-pretty text-base leading-relaxed text-white/80 sm:text-lg">{t('blog.list.subtitle')}</p>
        </div>
      </section>

      <main className="bg-[#fbf5f0]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          {categories.length > 0 && (
            <nav aria-label={t('blog.list.filter')} className="mb-8">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-stone-500">{t('blog.list.filter')}</p>
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
                <TopicChip href="/blog" active={!category} count={allCount}>
                  {t('blog.list.all')}
                </TopicChip>
                {categories.map((c) => (
                  <TopicChip key={c.category} href={listHref(c.category, 1)} active={category === c.category} count={c.count}>
                    {label(c.category)}
                  </TopicChip>
                ))}
              </div>
            </nav>
          )}

          {hero && <FeaturedCard post={hero} label={label} language={language} />}

          {list.length === 0 && !hero ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center">
              <Newspaper className="mx-auto mb-4 h-10 w-10 text-stone-400" aria-hidden />
              <h2 className="text-xl font-bold text-[#3b2416]">{t('blog.list.emptyTitle')}</h2>
              <p className="mt-2 text-stone-600">{t('blog.list.emptyText')}</p>
              {category && (
                <Link href="/blog" className="mt-5 inline-block text-sm font-semibold text-amber-700 underline">
                  {t('blog.list.clear')}
                </Link>
              )}
            </div>
          ) : (
            list.length > 0 && (
              <section aria-live="polite">
                <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h2 className="text-xl font-bold text-[#3b2416] sm:text-2xl">{category ? label(category) : t('blog.list.latest')}</h2>
                  <p className="text-sm text-stone-500">{t('blog.list.showing', { from, to, total })}</p>
                </div>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
                  {list.map((p) => (
                    <PostCard key={p.id} post={p} label={label} language={language} />
                  ))}
                </div>
                <Pagination page={page} pageCount={pageCount} category={category} />
              </section>
            )
          )}

          <aside className="mt-12 flex flex-col items-start gap-5 rounded-2xl bg-gradient-to-br from-[#3b2416] to-[#6f3f23] p-6 sm:mt-14 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="flex items-start gap-4">
              <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 sm:flex">
                <MessageCircle className="h-5 w-5 text-amber-100" aria-hidden />
              </span>
              <div>
                <h2 className="text-lg font-bold text-white sm:text-xl">{t('blog.list.ctaTitle')}</h2>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-white/75">{t('blog.list.ctaText')}</p>
              </div>
            </div>
            <Link
              href="/contact"
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full bg-amber-100 px-5 py-2.5 text-sm font-bold text-[#3b2416] transition-colors hover:bg-white sm:w-auto"
            >
              {t('blog.list.ctaButton')}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </aside>
        </div>
      </main>

      <Footer />
    </>
  );
}
