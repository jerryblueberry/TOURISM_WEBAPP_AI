import Image from '@/components/SiteImage';
import Link from 'next/link';
import { Camera, ArrowRight, Image as ImageIcon } from 'lucide-react';
import CompactAppealingNavbar from '@/app/components/CompactAppealingNavbar';
import Footer from '@/app/components/Footer';
import { apiGet, listFromResponse } from '@/lib/apiClient';
import { SITE_CONTACT } from '@/lib/siteContact';
import { generateMetadata as generateSEOMetadata, getKeywordsForContent } from '@/lib/seo';

export const revalidate = 300;

export async function generateMetadata() {
  return generateSEOMetadata({
    title: 'Himalayan Trekking Photo Gallery | Yatra Himalaya - Stunning Adventure Travel Images',
    description:
      'Explore stunning Himalayan trekking photos from Nepal, Bhutan, and beyond. Landscapes, cultural experiences, Everest Base Camp, Annapurna Circuit and more adventure travel images from Yatra Himalaya.',
    keywords: getKeywordsForContent('home', [
      'himalayan trekking photos',
      'nepal trekking gallery',
      'everest base camp photos',
      'annapurna trekking images',
      'himalaya adventure photos',
    ]),
    url: '/gallery',
    type: 'website',
    canonical: '/gallery',
  });
}

/** Order + wording of the sections, matching the `entityType` stored in the database. */
const SECTIONS = [
  { type: 'main', title: 'Featured collections' },
  { type: 'country', title: 'Countries' },
  { type: 'region', title: 'Regions' },
  { type: 'trek', title: 'Treks' },
  { type: 'tour', title: 'Tours' },
  { type: 'travelStyle', title: 'Travel styles' },
  { type: 'travelInfo', title: 'Travel guides' },
  { type: 'blog', title: 'Blog' },
];

function GalleryCard({ gallery, priority }) {
  const photos = gallery.imageCount || 0;
  return (
    <Link
      href={`/gallery/${gallery.id}`}
      className="group overflow-hidden rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[var(--yh-mist)]">
        {gallery.cover?.url ? (
          <Image
            src={gallery.cover.url}
            alt={gallery.cover.alt || gallery.title}
            fill
            priority={priority}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <ImageIcon className="h-10 w-10 text-[var(--yh-mist-deep)]" />
          </div>
        )}
        <span className="absolute right-2 top-2 rounded-[var(--yh-radius-sm)] bg-[var(--yh-slate)]/80 px-2 py-1 text-xs font-semibold text-white">
          {photos} {photos === 1 ? 'photo' : 'photos'}
        </span>
      </div>
      <div className="p-4">
        <h3 className="yh-brand line-clamp-2 text-lg font-bold text-[var(--yh-ink)] group-hover:text-[var(--yh-copper-deep)]">
          {gallery.title}
        </h3>
        <p className="mt-2 text-sm text-[var(--yh-ink-muted)]">
          {gallery.entity?.name || gallery.entity?.label}
        </p>
      </div>
    </Link>
  );
}

export default async function GalleryPage({ searchParams }) {
  const { type: activeType } = (await searchParams) || {};

  let galleries = [];
  let loadFailed = false;

  try {
    galleries = listFromResponse(await apiGet('/gallery'));
  } catch (error) {
    console.error('Error fetching galleries:', error);
    loadFailed = true;
  }

  const totalImages = galleries.reduce((sum, g) => sum + (g.imageCount || 0), 0);
  const present = SECTIONS.filter((s) => galleries.some((g) => g.entity?.type === s.type));
  const selected = present.find((s) => s.type === activeType);
  const sections = (selected ? [selected] : present)
    .map((s) => ({ ...s, items: galleries.filter((g) => g.entity?.type === s.type) }))
    .filter((s) => s.items.length > 0);

  let cardIndex = 0;

  return (
    <>
      <CompactAppealingNavbar />

      <div className="bg-[var(--yh-snow)]">
        <section className="border-b border-[var(--yh-line)] bg-white">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--yh-copper)]">
              Photo collections
            </p>
            <h1 className="yh-brand mt-3 text-4xl font-bold leading-tight text-[var(--yh-ink)] sm:text-5xl">
              Photo Gallery
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--yh-ink-muted)] sm:text-lg">
              Discover the Himalaya through photographs from our treks, tours and destinations.
            </p>
            <p className="mt-4 text-sm text-[var(--yh-muted)]">
              {galleries.length} {galleries.length === 1 ? 'gallery' : 'galleries'}
              <span aria-hidden="true"> · </span>
              {totalImages} {totalImages === 1 ? 'photo' : 'photos'}
            </p>

            {present.length > 1 && (
              <nav aria-label="Filter galleries" className="mt-6 flex gap-2 overflow-x-auto pb-1">
                <Link
                  href="/gallery"
                  className={`inline-flex min-h-11 shrink-0 items-center rounded-[var(--yh-radius-md)] border px-4 text-sm font-semibold ${
                    !selected
                      ? 'border-[var(--yh-slate)] bg-[var(--yh-slate)] text-white'
                      : 'border-[var(--yh-line)] bg-white text-[var(--yh-ink)] hover:bg-[var(--yh-snow)]'
                  }`}
                >
                  All ({galleries.length})
                </Link>
                {present.map((s) => {
                  const count = galleries.filter((g) => g.entity?.type === s.type).length;
                  const active = selected?.type === s.type;
                  return (
                    <Link
                      key={s.type}
                      href={`/gallery?type=${s.type}`}
                      className={`inline-flex min-h-11 shrink-0 items-center rounded-[var(--yh-radius-md)] border px-4 text-sm font-semibold ${
                        active
                          ? 'border-[var(--yh-slate)] bg-[var(--yh-slate)] text-white'
                          : 'border-[var(--yh-line)] bg-white text-[var(--yh-ink)] hover:bg-[var(--yh-snow)]'
                      }`}
                    >
                      {s.title} ({count})
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>
        </section>

        <section className="py-8 sm:py-12">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            {sections.length === 0 ? (
              <div className="rounded-[var(--yh-radius-lg)] border border-[var(--yh-line)] bg-white px-5 py-12 text-center">
                <Camera className="mx-auto mb-3 h-9 w-9 text-[var(--yh-copper)]" />
                <h2 className="yh-brand text-2xl font-bold text-[var(--yh-ink)]">
                  {loadFailed ? 'Galleries are unavailable right now' : 'No galleries yet'}
                </h2>
                <p className="mx-auto mt-2 max-w-md text-[var(--yh-ink-muted)]">
                  {loadFailed ? 'Please try again in a moment.' : "We're adding photo collections. Check back soon."}
                </p>
                <Link href="/" className="yh-cta-primary mt-6 min-h-11">
                  Back to home
                </Link>
              </div>
            ) : (
              <div className="space-y-10 sm:space-y-12">
                {sections.map((section) => (
                  <div key={section.type}>
                    <div className="mb-4 flex items-baseline gap-3">
                      <h2 className="yh-brand text-2xl font-bold text-[var(--yh-ink)]">{section.title}</h2>
                      <span className="text-sm text-[var(--yh-muted)]">{section.items.length}</span>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {section.items.map((gallery) => {
                        const priority = cardIndex < 4;
                        cardIndex += 1;
                        return <GalleryCard key={gallery.id} gallery={gallery} priority={priority} />;
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="border-t border-[var(--yh-line)] bg-white py-10 sm:py-12">
          <div className="mx-auto max-w-3xl px-4 text-center">
            <h2 className="yh-brand text-2xl font-bold text-[var(--yh-ink)] sm:text-3xl">Share your adventure photos</h2>
            <p className="mt-3 text-[var(--yh-ink-muted)]">
              Have great photos from your trek? Send them our way and they might be featured.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <a
                href={SITE_CONTACT.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="yh-cta-primary min-h-11 w-full sm:w-auto"
              >
                <Camera className="h-4 w-4" aria-hidden />
                Send via WhatsApp
              </a>
              <Link
                href="/contact"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--yh-radius-md)] border border-[var(--yh-line)] bg-white px-5 text-sm font-semibold text-[var(--yh-ink)] hover:bg-[var(--yh-snow)] sm:w-auto"
              >
                Contact us
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
        </section>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: 'Yatra Himalaya Photo Gallery',
            numberOfItems: galleries.length,
          }),
        }}
      />

      <Footer />
    </>
  );
}
