'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import SchemaForm from '@/components/admin/schemaForm/SchemaForm';
import useAdminOptions from '@/hooks/useAdminOptions';
import TrekSubnav from './TrekSubnav';
import { TREK_ENGINE, validateTrek } from './schema';
import TrekGallerySettings from './TrekMediaSettings';

/** Option lists: countries, regions of the chosen country, travel styles. */
function useTrekRefs({ formData, search, isEdit, setFormData }) {
  const countries = useAdminOptions('/api/countries?admin=true&limit=100&fields=options', 'name');
  const regions = useAdminOptions(formData.countryId ? `/api/regions?admin=true&limit=100&fields=options&countryId=${formData.countryId}` : null, 'name');
  const styles = useAdminOptions('/api/travel-styles?admin=true&limit=100&fields=options', 'name');

  // New trek opened from a country or region page: preselect it.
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
      travelStyle: styles.options.map((s) => ({ value: s.slug, label: s.label })),
      travelStyleLoading: styles.loading,
    },
  };
}

/** Changing the country clears a region that no longer belongs to it. */
function cascade(prev, next, path) {
  if (path === 'countryId' && prev.countryId !== next.countryId) return { ...next, regionId: '' };
  return next;
}

/** "View on website" needs the country and region slugs, which the form only holds as ids. */
function viewOnWebsite(formData, refs) {
  const country = refs.country?.find((c) => c.value === formData.countryId)?.slug;
  const region = refs.region?.find((r) => r.value === formData.regionId)?.slug;
  if (!country || !region || !formData.slug) return null;
  return (
    <Link href={`/${country}/${region}/${formData.slug}`} target="_blank" rel="noreferrer" className="admin-btn admin-btn-ghost">
      <ExternalLink className="h-4 w-4" aria-hidden /> View
    </Link>
  );
}

const TREK_FORM = {
  singular: 'trek',
  plural: 'Treks',
  apiPath: '/api/treks',
  listHref: '/admin/treks',
  galleryEntity: 'trek',
  GallerySettings: TrekGallerySettings,
  engine: TREK_ENGINE,
  validate: validateTrek,
  nameField: 'title',
  slugField: 'slug',
  maxGalleryImages: 40,
  describeNew: 'Create a trek. Enter the title, then draft each tab from it. Add the day-by-day itinerary next. French text is added with the EN / FR switch.',
  editTitle: (data) => data.title,
  // Same as the Itinerary and More details pages: saving keeps you where you are
  stay: true,
  describeEdit: () => 'Changes go live when you press Update trek.',
  emptyHint: 'Fill in the title to get started',
  useRefs: useTrekRefs,
  cascade,
  Subnav: (props) => <TrekSubnav {...props} active="core" />,
  extraActions: viewOnWebsite,
  // After creating, continue straight to the itinerary
  afterCreateHref: (id) => `/admin/treks/${id}/itinerary`,
  // Public pages are cached for an hour; refresh them as soon as the trek is saved
  revalidate: (data, refs) => {
    const country = refs.country?.find((c) => c.value === data.countryId)?.slug;
    const region = refs.region?.find((r) => r.value === data.regionId)?.slug;
    return {
      tags: ['treks', 'menu'],
      paths: ['/treks', ...(country && region && data.slug ? [`/${country}/${region}/${data.slug}`] : [])],
    };
  },
  // One tab at a time. The title is enough; the draft stays on the form until Create or Update.
  aiFill: {
    endpoint: '/api/treks/admin/fill-tab',
    tabs: ['basic', 'facts', 'pricing', 'content', 'seo'],
    source: 'trek title',
  },
  loadUrl: (id) => `/api/treks/${id}?admin=true&view=form`,
  translationContext: (data, refs) => {
    const country = refs.country?.find((c) => c.value === data.countryId)?.label;
    return `Himalayan trek "${data.title || 'a trek'}"${country ? ` in ${country}` : ''} offered by a trekking company`;
  },
};

/** Add / edit trek form (one component for both pages). */
export default function TrekForm({ trekId = null }) {
  return <SchemaForm config={TREK_FORM} entityId={trekId} />;
}
