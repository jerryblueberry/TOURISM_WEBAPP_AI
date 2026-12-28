import { NextResponse } from 'next/server';
import { apiGet, itemFromResponse } from '@/lib/apiClient';
import { getGalleryData } from '@/lib/menuHelper';
import { getTranslatedTrek } from '@/lib/translationHelpers/trek';
import { sectionData } from '@/lib/trekSections';
import { mediaPath, photoAlt } from '@/lib/mediaPath';

// One trek page section as JSON. Not under /api: that path belongs to the backend.
export const dynamic = 'force-dynamic';

function routeImages(trek) {
  return (Array.isArray(trek?.itineraryImages) ? trek.itineraryImages : [])
    .map((image) => (typeof image === 'string' ? { url: image } : image))
    .filter((image) => image?.url)
    .map((image) => ({ ...image, url: mediaPath(image.url) }));
}

async function galleryFor(trek) {
  const fromTable = await getGalleryData({ entityType: 'trek', entityId: trek.id || trek._id });
  const gallery = fromTable?.success ? fromTable.data[0] : null;
  const images = Array.isArray(gallery?.images) ? gallery.images.filter((image) => image?.url) : [];
  if (images.length) {
    return {
      images: images.map((image) => ({
        url: mediaPath(image.url),
        alt: photoAlt(image.alt, trek.title),
        caption: image.caption || '',
        ...(image.width && image.height ? { width: image.width, height: image.height } : {}),
      })),
      layout: gallery.settings?.layout || 'grid',
      showCaptions: gallery.settings?.showCaptions !== false,
      showThumbnails: gallery.settings?.showThumbnails !== false,
    };
  }
  const urls = (Array.isArray(trek.gallery) ? trek.gallery : []).map((item) => (typeof item === 'string' ? item : item?.url)).filter(Boolean);
  return urls.length
    ? { images: urls.map((url) => ({ url: mediaPath(url), alt: trek.title || '', caption: '' })), layout: 'grid', showCaptions: false, showThumbnails: true }
    : null;
}

export async function GET(request, { params }) {
  const { slug, section } = await params;
  const language = request.nextUrl.searchParams.get('lang') === 'fr' ? 'fr' : 'en';
  let trek = null;
  try {
    trek = itemFromResponse(await apiGet(`/treks/${encodeURIComponent(slug)}`));
  } catch (error) {
    if (error?.status !== 404) return NextResponse.json({ error: 'Unavailable' }, { status: 503 });
  }
  if (!trek) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const translated = getTranslatedTrek(trek, language);
  const extra =
    section === 'gallery'
      ? { gallery: await galleryFor(translated), routeImages: routeImages(translated) }
      : undefined;
  const data = sectionData(translated, section, extra);
  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(data, {
    headers: { 'Cache-Control': section === 'gallery' ? 'no-cache' : 'public, max-age=60, stale-while-revalidate=300' },
  });
}
