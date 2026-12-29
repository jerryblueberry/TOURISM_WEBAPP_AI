'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { PhotoDisplaySettings } from '@/components/admin/MediaDisplaySettings';
import SchemaForm from '@/components/admin/schemaForm/SchemaForm';
import useAdminOptions from '@/hooks/useAdminOptions';
import { TOUR_ENGINE, validateTour } from './schema';

/** Option lists: countries, regions of the chosen country, treks of the chosen region, travel styles. */
function useTourRefs({ formData, search, isEdit, setFormData }) {
  const countries = useAdminOptions('/api/countries?admin=true&limit=100&fields=options', 'name');
  const regions = useAdminOptions(formData.countryId ? `/api/regions?admin=true&limit=100&fields=options&countryId=${formData.countryId}` : null, 'name');
  const treks = useAdminOptions(formData.regionId ? `/api/treks?admin=true&limit=100&fields=options&regionId=${formData.regionId}` : null, 'title');
  const styles = useAdminOptions('/api/travel-styles?admin=true&limit=100&fields=options', 'name');

  // New tour opened from a country's page: preselect that country.
  const presetCountry = search.get('country');
  useEffect(() => {
    if (isEdit || !presetCountry || !countries.options.length) return;
    const match = countries.options.find((c) => c.slug === presetCountry);
    if (match) setFormData((prev) => (prev.countryId ? prev : { ...prev, countryId: match.value }));
  }, [isEdit, presetCountry, countries.options, setFormData]);

  return {
    refs: {
      country: countries.options,
      countryLoading: countries.loading,
      region: regions.options,
      regionLoading: regions.loading,
      trek: treks.options,
      trekLoading: treks.loading,
      travelStyle: styles.options.map((s) => ({ value: s.slug, label: s.label })),
      travelStyleLoading: styles.loading,
    },
  };
}

/** Changing a parent location clears the children that no longer belong to it. */
function cascade(prev, next, path) {
  if (path === 'countryId' && prev.countryId !== next.countryId) return { ...next, regionId: '', trekId: '' };
  if (path === 'regionId' && prev.regionId !== next.regionId) return { ...next, trekId: '' };
  return next;
}

function viewOnWebsite(formData) {
  if (!formData.liveSlug) return null;
  return (
    <Link href={`/tours/${formData.liveSlug}`} target="_blank" rel="noreferrer" className="admin-btn admin-btn-ghost">
      <ExternalLink className="h-4 w-4" aria-hidden /> View
    </Link>
  );
}

const TOUR_FORM = {
  singular: 'tour',
  plural: 'Tours',
  apiPath: '/api/tours',
  listHref: '/admin/tours',
  galleryEntity: 'tour',
  GallerySettings: PhotoDisplaySettings,
  engine: TOUR_ENGINE,
  validate: validateTour,
  nameField: 'title',
  slugField: 'slug',
  maxGalleryImages: 40,
  describeNew: 'Create a tour or package. Enter the title, then draft each tab from it. French text is added with the EN / FR switch.',
  editTitle: (data) => data.title,
  stay: true,
  describeEdit: () => 'Changes go live when you press Update tour.',
  extraActions: viewOnWebsite,
  revalidate: (data) => ({ tags: ['tours', 'menu'], paths: ['/tours', ...(data.slug ? [`/tours/${data.slug}`] : [])] }),
  emptyHint: 'Fill in the title to get started',
  useRefs: useTourRefs,
  cascade,
  translationContext: (data, refs) => {
    const country = refs.country?.find((c) => c.value === data.countryId)?.label;
    return `Travel ${data.type || 'tour'} "${data.title || 'a Himalayan tour'}"${country ? ` in ${country}` : ''} offered by a trekking company`;
  },
  // One tab at a time. Photos, links, and status stay manual. The draft stays on the form until Create or Update.
  aiFill: {
    endpoint: '/api/tours/admin/fill-tab',
    tabs: ['basic', 'location', 'pricing', 'itinerary', 'inclusions', 'services', 'booking', 'seo'],
    source: 'tour title',
  },
};

/** Add / edit tour form (one component for both pages). */
export default function TourForm({ tourId = null }) {
  return <SchemaForm config={TOUR_FORM} entityId={tourId} />;
}
