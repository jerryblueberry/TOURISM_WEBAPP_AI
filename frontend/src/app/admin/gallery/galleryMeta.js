import { Globe, MapPin, Mountain, Package, Palette, BookOpen, Newspaper, Image as ImageIcon } from 'lucide-react';

/** What a gallery can belong to. `api` is where the picker loads the items from. */
export const ENTITY_TYPES = {
  main: { label: 'General', long: 'General (not tied to a page)', icon: ImageIcon, tone: 'neutral' },
  country: { label: 'Country', long: 'Country', icon: Globe, tone: 'info', api: '/api/countries', name: 'name' },
  region: { label: 'Region', long: 'Region', icon: MapPin, tone: 'success', api: '/api/regions', name: 'name' },
  trek: { label: 'Trek', long: 'Trek', icon: Mountain, tone: 'warning', api: '/api/treks', name: 'title' },
  tour: { label: 'Tour', long: 'Tour or package', icon: Package, tone: 'accent', api: '/api/tours', name: 'title' },
  travelStyle: { label: 'Travel style', long: 'Travel style', icon: Palette, tone: 'accent', api: '/api/travel-styles', name: 'name' },
  travelInfo: { label: 'Travel guide', long: 'Travel guide', icon: BookOpen, tone: 'info', api: '/api/travel-info', name: 'title' },
  blog: { label: 'Blog post', long: 'Blog post', icon: Newspaper, tone: 'neutral', api: '/api/blog', name: 'title' },
};

export const CATEGORIES = {
  gallery: 'General',
  hero: 'Hero images',
  itinerary: 'Itinerary',
  accommodation: 'Accommodation',
  landscape: 'Landscape',
  people: 'People',
  culture: 'Culture',
  wildlife: 'Wildlife',
  other: 'Other',
};

export const LAYOUTS = {
  grid: 'Grid',
  masonry: 'Masonry',
  carousel: 'Carousel',
  slider: 'Slider',
};

export const STATUS_LABEL = { PUBLISHED: 'Published', DRAFT: 'Draft', SCHEDULED: 'Scheduled', ARCHIVED: 'Archived' };
export const STATUS_TONE = { PUBLISHED: 'success', DRAFT: 'warning', SCHEDULED: 'accent', ARCHIVED: 'neutral' };

export const entityTypeOf = (type) => ENTITY_TYPES[type] || { label: type || 'Other', long: type || 'Other', icon: ImageIcon, tone: 'neutral' };

/** Public page of the gallery itself. */
export const publicHref = (g) => `/gallery/${g.id}`;

/** Flattens an API gallery for the screens (settings mirrored at the top level by the backend). */
export function normalizeGallery(g) {
  const s = g.settings || {};
  return {
    id: g.id,
    title: g.title || 'Untitled gallery',
    description: g.description ?? s.description ?? '',
    category: g.category ?? s.category ?? 'gallery',
    featured: Boolean(g.featured ?? s.featured),
    order: Number(g.order ?? s.order) || 0,
    layout: s.layout || 'grid',
    showCaptions: s.showCaptions !== false,
    showThumbnails: s.showThumbnails !== false,
    autoPlay: Boolean(s.autoPlay),
    maxImages: Number(s.maxImages) || 50,
    entityType: g.entityType,
    entityId: g.entityId,
    entity: g.entity || null,
    status: g.status || 'PUBLISHED',
    visible: g.visible !== false,
    imageCount: g.imageCount ?? g.images?.length ?? 0,
    cover: g.cover || (g.images?.[0] ? { url: g.images[0].url, alt: g.images[0].alt } : null),
    images: g.images || [],
    createdAt: g.createdAt,
    updatedAt: g.updatedAt,
  };
}

export const formatDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};
