import { notFound } from 'next/navigation';
import Image from '@/components/SiteImage';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Camera, Grid, Calendar, MapPin, ExternalLink, Image as ImageIcon } from 'lucide-react';
import CompactAppealingNavbar from '@/app/components/CompactAppealingNavbar';
import Footer from '@/app/components/Footer';
import GalleryDisplay from '@/app/components/GalleryDisplay';
import { apiGet, itemFromResponse, listFromResponse } from '@/lib/apiClient';

export const dynamic = 'force-dynamic';

/** Public gallery from the API (published + visible only). Returns null when missing. */
async function getGallery(id) {
  try {
    return itemFromResponse(await apiGet(`/gallery/${encodeURIComponent(id)}`));
  } catch (error) {
    if (error.status === 404 || error.status === 400) return null;
    throw error;
  }
}

async function getRelated(gallery) {
  try {
    const result = await apiGet('/gallery', { entityType: gallery.entity?.type, limit: 7 });
    return listFromResponse(result)
      .filter((g) => g.id !== gallery.id)
      .slice(0, 3);
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const gallery = await getGallery(id);
  if (!gallery) return { title: 'Gallery not found' };

  const count = gallery.imageCount ?? gallery.images?.length ?? 0;
  const where = gallery.entity?.name && gallery.entity.type !== 'main' ? ` from ${gallery.entity.name}` : '';
  const description = `Browse ${count} photo${count === 1 ? '' : 's'}${where} in the ${gallery.title} gallery by Yatra Himalaya.`;
  return {
    title: `${gallery.title} | Photo Gallery`,
    description,
    alternates: { canonical: `/gallery/${gallery.id}` },
    openGraph: {
      title: `${gallery.title} | Photo Gallery`,
      description,
      type: 'website',
      images: gallery.cover?.url ? [gallery.cover.url] : [],
    },
  };
}

export default async function GalleryDetailPage({ params }) {
  const { id } = await params;
  const gallery = await getGallery(id);
  if (!gallery) notFound();

  const related = await getRelated(gallery);

  const images = gallery.images || [];
  const entity = gallery.entity || {};
  const settings = gallery.settings && typeof gallery.settings === 'object' ? gallery.settings : {};
  const isLinked = entity.type !== 'main' && entity.name;
  const updated = new Date(gallery.updatedAt || gallery.createdAt);

  return (
    <>
      <CompactAppealingNavbar />

      <section className="relative bg-white overflow-hidden border-b border-slate-100">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-100/20 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-56 h-56 bg-purple-100/20 rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <Link
              href="/gallery"
              className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-all group text-sm"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              <span className="font-medium">All galleries</span>
            </Link>
            <span className="px-3 py-1.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white text-xs font-bold rounded-full shadow-md">
              {entity.label || 'Gallery'}
            </span>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-blue-600 uppercase tracking-wider">Photo gallery</span>
                <div className="h-0.5 flex-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full" />
              </div>
              <h1 className="text-3xl md:text-4xl lg:text-5xl font-black text-slate-900 leading-tight tracking-tight">
                {gallery.title}
              </h1>
              {isLinked && (
                <p className="text-base md:text-lg text-slate-600 leading-relaxed max-w-2xl">
                  Photos from {entity.name}.
                </p>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-xl px-4 py-2.5 text-sm">
                  <Grid className="w-4 h-4 text-blue-600" />
                  <span className="font-black text-slate-900">{images.length}</span>
                  <span className="text-slate-600">photo{images.length === 1 ? '' : 's'}</span>
                </div>
                {!Number.isNaN(updated.getTime()) && (
                  <div className="inline-flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm">
                    <Calendar className="w-4 h-4 text-slate-500" />
                    <span className="text-slate-600">Updated</span>
                    <span className="font-bold text-slate-900">
                      {updated.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                  </div>
                )}
                {isLinked && entity.href && (
                  <Link
                    href={entity.href}
                    className="inline-flex items-center gap-2 bg-white border border-slate-200 hover:border-blue-300 hover:text-blue-700 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors"
                  >
                    <MapPin className="w-4 h-4" />
                    Explore {entity.name}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative py-8 md:py-12 bg-white overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {images.length > 0 ? (
            <div className="bg-white rounded-2xl border-2 border-slate-200 shadow-xl overflow-hidden">
              <div className="p-4 md:p-6 lg:p-8">
                <GalleryDisplay
                  images={images}
                  title=""
                  layout={settings.layout || 'grid'}
                  showCaptions={settings.showCaptions !== false}
                  showThumbnails={settings.showThumbnails !== false}
                  autoPlay={Boolean(settings.autoPlay)}
                />
              </div>
            </div>
          ) : (
            <div className="text-center py-12 bg-slate-50 rounded-2xl border-2 border-slate-200">
              <Camera className="w-10 h-10 mx-auto mb-3 text-blue-600" />
              <h2 className="text-2xl font-black text-slate-900 mb-2">No photos yet</h2>
              <p className="text-slate-600 mb-5">This gallery is being put together. Check back soon.</p>
              <Link href="/gallery" className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white font-bold rounded-full text-sm">
                <ArrowLeft className="w-4 h-4" /> Back to galleries
              </Link>
            </div>
          )}
        </div>
      </section>

      {related.length > 0 && (
        <section className="py-10 md:py-14 bg-slate-50 border-t border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-end justify-between gap-3 mb-6">
              <div>
                <div className="text-xs font-black text-blue-600 uppercase tracking-wider mb-1">Keep exploring</div>
                <h2 className="text-2xl md:text-3xl font-black text-slate-900">More galleries</h2>
              </div>
              <Link href="/gallery" className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 hover:text-blue-700">
                View all <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {related.map((g) => (
                <Link
                  key={g.id}
                  href={`/gallery/${g.id}`}
                  className="group bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg transition-shadow"
                >
                  <div className="relative aspect-[4/3] bg-slate-100">
                    {g.cover?.url ? (
                      <Image
                        src={g.cover.url}
                        alt={g.cover.alt || g.title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <ImageIcon className="w-10 h-10 text-slate-300" />
                      </div>
                    )}
                    <span className="absolute top-2 right-2 bg-black/70 text-white px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5">
                      <Grid className="w-3 h-3" /> {g.imageCount}
                    </span>
                  </div>
                  <div className="p-4">
                    <h3 className="font-black text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">{g.title}</h3>
                    <p className="text-xs text-slate-500 mt-1">{g.entity?.label}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'ImageGallery',
            name: gallery.title,
            numberOfItems: images.length,
            image: images.map((img) => img.url),
            datePublished: gallery.createdAt,
            dateModified: gallery.updatedAt,
          }),
        }}
      />

      <Footer />
    </>
  );
}
