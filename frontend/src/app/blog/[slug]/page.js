import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import { apiGet, withMongoId, itemFromResponse, listFromResponse } from '@/lib/apiClient';
import { generateMetadata as generateSEOMetadata, generateBreadcrumbSchema, generateFAQSchema } from '@/lib/seo';
import StructuredData from '@/app/components/StructuredData';
import { getTranslatedBlog } from '@/lib/translationHelpers/blog';
import { getTranslatedField, getLanguageFromCookies } from '@/lib/translationHelpers';
import { serializeForClient } from '@/lib/serialization';
import { withStaticParams } from '@/lib/staticParams';
import { getGalleryData } from '@/lib/menuHelper';
import { postWordCount, blogCategoryLabel, normalizeTrekMedia } from '@tourism/shared';
import { SITE_URL, absoluteUrl } from '@/lib/blogPublic';
import BlogPostClient from './BlogPostClient';

export const dynamicParams = true;

async function safeApiGet(path, query) {
  try {
    return await apiGet(path, query);
  } catch (err) {
    if (err?.status === 404) return null;
    throw err;
  }
}

async function loadPost(slug) {
  const res = await safeApiGet(`/blog/${slug}`);
  const post = withMongoId(itemFromResponse(res));
  // The API only returns live posts to the public; keep the check as a safety net.
  if (!post || post.visible === false || post.status !== 'PUBLISHED') return null;
  return post;
}

export async function generateStaticParams() {
  return withStaticParams(async () => {
    const data = await apiGet('/blog', { limit: 100, view: 'card' });
    return withMongoId(listFromResponse(data))
      .map((p) => ({ slug: p.slug }))
      .filter((row) => row.slug);
  });
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const language = getLanguageFromCookies(await cookies());
  const post = await loadPost(slug);
  if (!post) return { title: 'Article not found', robots: { index: false } };

  // seoEffective = the editor's SEO fields, else values generated from the article itself (in the visitor's language).
  const t = getTranslatedBlog(post, language);
  const seo = t.seoEffective;
  const metadata = generateSEOMetadata({
    title: seo.metaTitle || t.title,
    description: seo.metaDescription || t.excerpt,
    keywords: seo.keywords,
    image: absoluteUrl(seo.ogImage || post.featuredImage),
    url: `/blog/${slug}`,
    type: 'article',
    section: post.category ? blogCategoryLabel(post.category) : undefined,
    tags: post.tags || [],
    author: post.authorName || undefined,
    publishedTime: post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined,
    modifiedTime: post.updatedAt ? new Date(post.updatedAt).toISOString() : undefined,
    noindex: Boolean(seo.noindex),
  });
  // An editor-supplied canonical is a full URL (or a path); generateSEOMetadata only understands paths.
  // The shared helper appends the brand and re-truncates, which would turn a 55-character title into "...".
  // Keep the whole title when it fits with the brand, otherwise show it without the brand rather than cut it.
  const baseTitle = seo.metaTitle || t.title;
  const branded = baseTitle.includes('Yatra Himalaya') ? baseTitle : `${baseTitle} | Yatra Himalaya`;
  const finalTitle = branded.length <= 60 ? branded : baseTitle;
  // Same for the description: use exactly what the editor wrote (or what was generated from the article).
  const description = seo.metaDescription || metadata.description;
  metadata.description = description;
  metadata.title = { absolute: finalTitle };
  metadata.openGraph = { ...metadata.openGraph, title: finalTitle };
  metadata.twitter = { ...metadata.twitter, title: finalTitle };
  if (seo.canonicalUrl) metadata.alternates = { ...metadata.alternates, canonical: absoluteUrl(seo.canonicalUrl) };
  return metadata;
}

/** Treks, regions and countries the editor linked to this post, ready to render as links. */
async function loadPlaces(post) {
  const wantTreks = post.relatedTrekIds || [];
  const wantRegions = post.relatedRegionIds || [];
  const wantCountries = post.relatedCountryIds || [];
  if (!wantTreks.length && !wantRegions.length && !wantCountries.length) return { treks: [], places: [] };

  const [treksRes, regionsRes, countriesRes] = await Promise.all([
    wantTreks.length ? apiGet('/treks', { limit: 100, view: 'card' }).catch(() => null) : null,
    wantRegions.length ? apiGet('/regions', { limit: 100, view: 'card' }).catch(() => null) : null,
    wantCountries.length ? apiGet('/countries', { limit: 100, view: 'card' }).catch(() => null) : null,
  ]);
  // withMongoId turns `country` / `region` into URL slugs, which is exactly what the links need.
  const treks = withMongoId(listFromResponse(treksRes))
    .filter((tr) => wantTreks.includes(tr.id) && tr.country && tr.region)
    .map((tr) => ({
      id: tr.id,
      title: tr.title,
      translations: tr.translations,
      image: tr.featuredImage,
      durationDays: tr.durationDays,
      href: `/${tr.country}/${tr.region}/${tr.slug}`,
    }));

  const places = [
    ...withMongoId(listFromResponse(countriesRes))
      .filter((c) => wantCountries.includes(c.id))
      .map((c) => ({ id: c.id, name: c.name, translations: c.translations, href: `/${c.slug}` })),
    ...withMongoId(listFromResponse(regionsRes))
      .filter((r) => wantRegions.includes(r.id) && r.country)
      .map((r) => ({ id: r.id, name: r.name, translations: r.translations, href: `/${r.country}/${r.slug}` })),
  ];
  return { treks, places };
}

export default async function BlogPostPage({ params }) {
  const { slug } = await params;
  const language = getLanguageFromCookies(await cookies());

  const post = await loadPost(slug);
  if (!post) notFound();

  const [{ treks, places }, relatedRes, galleryRes] = await Promise.all([
    loadPlaces(post),
    apiGet('/blog', { limit: 3, exclude: post.id, view: 'card', ...(post.category ? { category: post.category } : {}) }).catch(() => null),
    getGalleryData({ entityType: 'blog', entityId: post.id }),
  ]);
  const gallery = galleryRes?.success ? galleryRes.data?.[0] : null;
  let related = withMongoId(listFromResponse(relatedRes));
  // Fewer than three in the same category: top up with the newest from anywhere.
  if (related.length < 3) {
    const more = await apiGet('/blog', { limit: 6, exclude: post.id, view: 'card' }).catch(() => null);
    const have = new Set(related.map((r) => r.id));
    related = [...related, ...withMongoId(listFromResponse(more)).filter((r) => !have.has(r.id))].slice(0, 3);
  }

  const t = getTranslatedBlog(post, language);
  const seo = t.seoEffective;
  const url = `/blog/${slug}`;
  const image = absoluteUrl(seo.ogImage || post.featuredImage);
  const faqs = (t.faqs || []).filter((f) => f.question && f.answer);

  const structuredData = [
    generateBreadcrumbSchema([
      { name: 'Home', url: '/' },
      { name: 'Blog', url: '/blog' },
      { name: t.title, url },
    ]),
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: (seo.metaTitle || t.title).slice(0, 110),
      name: t.title,
      description: seo.metaDescription || t.excerpt || undefined,
      image: image ? [image] : undefined,
      datePublished: post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined,
      dateModified: post.updatedAt ? new Date(post.updatedAt).toISOString() : undefined,
      author: post.authorName ? { '@type': 'Person', name: post.authorName } : { '@type': 'Organization', name: 'Yatra Himalaya', url: SITE_URL },
      publisher: { '@id': `${SITE_URL}#organization` },
      mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE_URL}${url}` },
      url: `${SITE_URL}${url}`,
      inLanguage: language,
      wordCount: postWordCount(t),
      keywords: seo.keywords?.length ? seo.keywords.join(', ') : undefined,
      articleSection: post.category ? blogCategoryLabel(post.category) : undefined,
    },
    ...(faqs.length ? [generateFAQSchema(faqs)] : []),
  ];

  // The client only needs names in the visitor's language for places and treks.
  const trekCards = treks.map((tr) => ({ ...tr, title: getTranslatedField(tr, language, 'title') || tr.title }));
  const placeLinks = places.map((p) => ({ ...p, name: getTranslatedField(p, language, 'name') || p.name }));

  return (
    <>
      <StructuredData data={structuredData} />
      <BlogPostClient
        post={serializeForClient(post)}
        related={serializeForClient(related)}
        treks={serializeForClient(trekCards)}
        places={serializeForClient(placeLinks)}
        photos={gallery?.images?.length ? serializeForClient(gallery.images) : []}
        photoSettings={normalizeTrekMedia('photos', post.mediaDisplay?.photos, gallery?.settings)}
      />
    </>
  );
}
