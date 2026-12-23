import Image from 'next/image';
import Link from 'next/link';
import { Camera, Grid, ArrowRight, Image as ImageIcon, MapPin } from 'lucide-react';
import CompactAppealingNavbar from '@/app/components/CompactAppealingNavbar';
import Footer from '@/app/components/Footer';
import { apiGet, listFromResponse } from '@/lib/apiClient';
import { generateMetadata as generateSEOMetadata, getKeywordsForContent } from '@/lib/seo';

export const dynamic = 'force-dynamic';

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

function GalleryCard({ gallery }) {
  return (
    <Link
      href={`/gallery/${gallery.id}`}
      className="group bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300"
    >
      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
        {gallery.cover?.url ? (
          <Image
            src={gallery.cover.url}
            alt={gallery.cover.alt || gallery.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover group-hover:scale-110 transition-transform duration-500"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <ImageIcon className="w-12 h-12 text-slate-300" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        <span className="absolute top-2 right-2 bg-black/75 backdrop-blur-sm text-white px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5">
          <Grid className="w-3 h-3" />
          {gallery.imageCount}
        </span>
      </div>
      <div className="p-4">
        <h3 className="text-base md:text-lg font-black text-slate-900 line-clamp-1 group-hover:text-blue-600 transition-colors">
          {gallery.title}
        </h3>
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 text-xs">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-semibold">
            {gallery.entity?.type !== 'main' && <MapPin className="w-3 h-3" />}
            {gallery.entity?.name || gallery.entity?.label}
          </span>
          <span className="inline-flex items-center gap-1 text-slate-400 group-hover:text-blue-600 transition-colors font-medium">
            View <ArrowRight className="w-3 h-3" />
          </span>
        </div>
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

  // Only offer filters for types that actually have galleries
  const present = SECTIONS.filter((s) => galleries.some((g) => g.entity?.type === s.type));
  const selected = present.find((s) => s.type === activeType);
  const sections = (selected ? [selected] : present)
    .map((s) => ({ ...s, items: galleries.filter((g) => g.entity?.type === s.type) }))
    .filter((s) => s.items.length > 0);

  return (
    <>
      <CompactAppealingNavbar />

      <section className="relative bg-white overflow-hidden border-b border-slate-100">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-100/20 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-56 h-56 bg-purple-100/20 rounded-full blur-3xl" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
          <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-blue-600 uppercase tracking-wider">Photo collections</span>
                <div className="h-0.5 flex-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full" />
              </div>
              <h1 className="text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-black text-slate-900 leading-tight tracking-tight">
                Photo Gallery
              </h1>
              <p className="text-base md:text-lg text-slate-600 leading-relaxed max-w-2xl">
                Discover the Himalaya through photographs from our treks, tours and destinations.
              </p>
            </div>
            <div className="lg:col-span-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-100 text-center">
                  <div className="text-2xl md:text-3xl font-black text-slate-900">{galleries.length}</div>
                  <div className="text-xs font-semibold text-slate-600 uppercase tracking-wide mt-1">Galleries</div>
                </div>
                <div className="bg-purple-50 rounded-xl p-4 border border-purple-100 text-center">
                  <div className="text-2xl md:text-3xl font-black text-slate-900">{totalImages}</div>
                  <div className="text-xs font-semibold text-slate-600 uppercase tracking-wide mt-1">Photos</div>
                </div>
              </div>
            </div>
          </div>

          {present.length > 1 && (
            <nav aria-label="Filter galleries" className="mt-8 flex flex-wrap gap-2">
              <Link
                href="/gallery"
                className={`px-4 py-2 rounded-full text-sm font-bold border transition-colors ${
                  !selected
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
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
                    className={`px-4 py-2 rounded-full text-sm font-bold border transition-colors ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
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

      <section className="relative py-8 md:py-12 lg:py-16 bg-white overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {sections.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-2xl border-2 border-slate-200">
              <Camera className="w-10 h-10 mx-auto mb-3 text-blue-600" />
              <h2 className="text-2xl md:text-3xl font-black text-slate-900 mb-2">
                {loadFailed ? 'Galleries are unavailable right now' : 'No galleries yet'}
              </h2>
              <p className="text-slate-600 mb-6 max-w-md mx-auto">
                {loadFailed ? 'Please try again in a moment.' : "We're adding photo collections. Check back soon!"}
              </p>
              <Link href="/" className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-bold rounded-full text-sm">
                Back to home
              </Link>
            </div>
          ) : (
            <div className="space-y-12 md:space-y-16">
              {sections.map((section) => (
                <div key={section.type} className="space-y-4 md:space-y-6">
                  <div className="flex items-center gap-3">
                    <h2 className="text-xl md:text-2xl font-black text-slate-900">{section.title}</h2>
                    <span className="px-2.5 py-0.5 bg-slate-100 text-slate-600 text-xs font-bold rounded-full">
                      {section.items.length}
                    </span>
                    <div className="h-px flex-1 bg-slate-200" />
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                    {section.items.map((gallery) => (
                      <GalleryCard key={gallery.id} gallery={gallery} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="py-10 md:py-14 bg-slate-50 border-t border-slate-200">
        <div className="max-w-3xl mx-auto px-4 text-center space-y-4">
          <h2 className="text-2xl md:text-3xl font-black text-slate-900">Share your adventure photos</h2>
          <p className="text-slate-600">Have great photos from your trek? Send them our way and they might be featured.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
            <a
              href="https://wa.me/9779851087925"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-full text-sm transition-colors"
            >
              <Camera className="w-4 h-4" /> Send via WhatsApp
            </a>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-full text-sm transition-colors"
            >
              Contact us <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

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
