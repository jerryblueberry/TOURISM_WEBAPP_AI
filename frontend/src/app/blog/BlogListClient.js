'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import Image from '@/components/SiteImage';
import { ArrowRight, ChevronLeft, ChevronRight, Clock, MessageCircle, Newspaper, Star } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { useLanguage } from '@/app/contexts/LanguageContext';
import { getTranslatedBlog } from '@/lib/translationHelpers/blog';
import { blogCategoryLabel } from '@tourism/shared';
import { formatDate } from '@/lib/blogPublic';

const chipBase =
  'inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--yh-radius-md)] border px-3.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yh-copper)]';
const chipOn = 'border-[var(--yh-slate)] bg-[var(--yh-slate)] text-white';
const chipOff = 'border-[var(--yh-line)] bg-white text-[var(--yh-ink)] hover:bg-[var(--yh-snow)]';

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
      <span className={`rounded-full px-1.5 text-xs font-bold tabular-nums leading-5 ${active ? 'bg-white/20 text-white' : 'bg-[var(--yh-copper-soft)] text-[var(--yh-copper-deep)]'}`}>{count}</span>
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
    <div className="flex h-full w-full items-center justify-center bg-[var(--yh-mist)]">
      <Newspaper className="h-12 w-12 text-[var(--yh-muted)]" strokeWidth={1.5} aria-hidden />
    </div>
  );
}

function Meta({ post, language }) {
  const { t } = useTranslation();
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--yh-muted)]">
      {post.publishedAt && <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, language)}</time>}
      <span className="inline-flex items-center gap-1">
        <Clock className="h-3.5 w-3.5" aria-hidden />
        {t('blog.list.minRead', { minutes: post.readingMinutes || 1 })}
      </span>
    </p>
  );
}

function PostCard({ post, label, language, priority = false }) {
  const { t } = useTranslation();
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yh-copper)] focus-visible:ring-offset-2"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-[var(--yh-mist)]">
        <PostImage post={post} priority={priority} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
        {post.category && (
          <span className="absolute left-3 top-3 rounded-[var(--yh-radius-sm)] bg-white/95 px-2.5 py-1 text-xs font-semibold text-[var(--yh-ink)]">{label(post.category)}</span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <Meta post={post} language={language} />
        <h3 className="yh-brand mt-2 text-lg font-bold leading-snug text-[var(--yh-ink)] transition-colors group-hover:text-[var(--yh-copper-deep)]">{post.title}</h3>
        {post.excerpt && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--yh-ink-muted)]">{post.excerpt}</p>}
        <div className="mt-auto pt-4">
          <span className="flex items-center gap-1.5 border-t border-[var(--yh-line)] pt-4 text-sm font-semibold text-[var(--yh-copper-deep)]">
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
      className="group mb-8 grid overflow-hidden rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--yh-copper)] focus-visible:ring-offset-2 lg:grid-cols-2"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-[var(--yh-mist)] lg:aspect-auto lg:min-h-[20rem]">
        <PostImage post={post} priority sizes="(min-width: 1024px) 50vw, 100vw" />
      </div>
      <div className="flex flex-col justify-center p-6 sm:p-8">
        <p className="mb-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-[var(--yh-radius-sm)] bg-[var(--yh-slate)] px-2.5 py-1 text-xs font-semibold text-white">
            <Star className="h-3 w-3 fill-current" aria-hidden />
            {t('blog.list.featured')}
          </span>
          {post.category && <span className="rounded-[var(--yh-radius-sm)] bg-[var(--yh-copper-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--yh-copper-deep)]">{label(post.category)}</span>}
        </p>
        <h2 className="yh-brand text-balance text-2xl font-bold leading-tight text-[var(--yh-ink)] transition-colors group-hover:text-[var(--yh-copper-deep)] sm:text-3xl">{post.title}</h2>
        {post.excerpt && <p className="mt-3 line-clamp-4 text-base leading-relaxed text-[var(--yh-ink-muted)]">{post.excerpt}</p>}
        <div className="mt-4">
          <Meta post={post} language={language} />
        </div>
        <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--yh-copper-deep)]">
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
  const btn = 'inline-flex min-h-11 items-center gap-1.5 rounded-[var(--yh-radius-md)] px-4 text-sm font-semibold';
  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-between gap-3">
      {page > 1 ? (
        <Link href={listHref(category, page - 1)} rel="prev" className={`${btn} border border-[var(--yh-line)] bg-white text-[var(--yh-ink)] hover:bg-[var(--yh-snow)]`}>
          <ChevronLeft className="h-4 w-4" aria-hidden />
          {t('blog.list.prev')}
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm tabular-nums text-[var(--yh-muted)]">
        {page} / {pageCount}
      </span>
      {page < pageCount ? (
        <Link href={listHref(category, page + 1)} rel="next" className={`${btn} bg-[var(--yh-slate)] text-white hover:bg-[var(--yh-slate-mid)]`}>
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
    <div className="bg-[var(--yh-snow)]">
      <section className="border-b border-[var(--yh-line)] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper)]">{t('blog.list.filter')}</p>
          <h1 className="yh-brand mt-3 max-w-3xl text-4xl font-bold leading-tight text-[var(--yh-ink)] sm:text-5xl">{t('blog.list.title')}</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--yh-ink-muted)] sm:text-lg">{t('blog.list.subtitle')}</p>
        </div>
      </section>

      <main>
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          {categories.length > 0 && (
            <nav aria-label={t('blog.list.filter')} className="mb-8">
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
            <div className="rounded-[var(--yh-radius-lg)] border border-dashed border-[var(--yh-line)] bg-white px-6 py-16 text-center">
              <Newspaper className="mx-auto mb-4 h-10 w-10 text-[var(--yh-muted)]" aria-hidden />
              <h2 className="yh-brand text-xl font-bold text-[var(--yh-ink)]">{t('blog.list.emptyTitle')}</h2>
              <p className="mt-2 text-[var(--yh-ink-muted)]">{t('blog.list.emptyText')}</p>
              {category && (
                <Link href="/blog" className="mt-5 inline-block text-sm font-semibold text-[var(--yh-copper-deep)] underline">
                  {t('blog.list.clear')}
                </Link>
              )}
            </div>
          ) : (
            list.length > 0 && (
              <section aria-live="polite">
                <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h2 className="yh-brand text-xl font-bold text-[var(--yh-ink)] sm:text-2xl">{category ? label(category) : t('blog.list.latest')}</h2>
                  <p className="text-sm text-[var(--yh-muted)]">{t('blog.list.showing', { from, to, total })}</p>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((p, index) => (
                    <PostCard key={p.id} post={p} label={label} language={language} priority={!hero && index < 3} />
                  ))}
                </div>
                <Pagination page={page} pageCount={pageCount} category={category} />
              </section>
            )
          )}

          <aside className="mt-12 flex flex-col items-start gap-5 rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-[var(--yh-radius-md)] bg-[var(--yh-copper-soft)] text-[var(--yh-copper-deep)] sm:flex">
                <MessageCircle className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <h2 className="yh-brand text-lg font-bold text-[var(--yh-ink)] sm:text-xl">{t('blog.list.ctaTitle')}</h2>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-[var(--yh-ink-muted)]">{t('blog.list.ctaText')}</p>
              </div>
            </div>
            <Link href="/contact" className="yh-cta-primary min-h-11 w-full sm:w-auto">
              {t('blog.list.ctaButton')}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </aside>
        </div>
      </main>
    </div>
  );
}
