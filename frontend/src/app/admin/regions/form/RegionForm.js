'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { PhotoDisplaySettings } from '@/components/admin/MediaDisplaySettings';
import SchemaForm from '@/components/admin/schemaForm/SchemaForm';
import useAdminOptions from '@/hooks/useAdminOptions';
import { REGION_ENGINE, validateRegion } from './schema';

/** Option lists for the form: countries, plus the `?country=slug` preset from the countries list. */
function useRegionRefs({ search, isEdit, setFormData }) {
  const countries = useAdminOptions('/api/countries?admin=true&limit=100&fields=options', 'name');

  // New region opened from a country's "Regions" link: preselect that country.
  const presetCountry = search.get('country');
  useEffect(() => {
    if (isEdit || !presetCountry || !countries.options.length) return;
    const match = countries.options.find((c) => c.slug === presetCountry);
    if (match) setFormData((prev) => (prev.countryId ? prev : { ...prev, countryId: match.value }));
  }, [isEdit, presetCountry, countries.options, setFormData]);

  return { refs: { country: countries.options, countryLoading: countries.loading } };
}

const countrySlug = (refs, id) => refs.country?.find((c) => c.value === id)?.slug;

function viewOnWebsite(formData, refs) {
  const country = countrySlug(refs, formData.liveCountryId);
  if (!formData.liveSlug || !country) return null;
  return (
    <Link href={`/${country}/${formData.liveSlug}`} target="_blank" rel="noreferrer" className="admin-btn admin-btn-ghost">
      <ExternalLink className="h-4 w-4" aria-hidden /> View
    </Link>
  );
}

const REGION_FORM = {
  singular: 'region',
  plural: 'Regions',
  apiPath: '/api/regions',
  listHref: '/admin/regions',
  galleryEntity: 'region',
  GallerySettings: PhotoDisplaySettings,
  maxGalleryImages: 40,
  engine: REGION_ENGINE,
  validate: validateRegion,
  nameField: 'name',
  slugField: 'slug',
  describeNew: 'Create a trekking region. Enter the name, choose the country, then draft each tab from the name. French text is added with the EN / FR switch.',
  editTitle: (data) => data.name,
  stay: true,
  describeEdit: () => 'Changes go live when you press Update region.',
  extraActions: viewOnWebsite,
  revalidate: (data, refs) => {
    const country = countrySlug(refs, data.countryId);
    return { tags: ['regions', 'menu'], paths: country && data.slug ? [`/${country}`, `/${country}/${data.slug}`] : [] };
  },
  emptyHint: 'Fill in the name and country to get started',
  useRefs: useRegionRefs,
  translationContext: (data, refs) => {
    const country = refs.country?.find((c) => c.value === data.countryId)?.label;
    return `Region profile for ${data.name || 'a Himalayan region'}${country ? ` in ${country}` : ''}`;
  },
  // One tab at a time. Photos, links, and status stay manual. The draft stays on the form until Create or Update.
  aiFill: {
    endpoint: '/api/regions/admin/fill-tab',
    tabs: ['basic', 'geography', 'access', 'climate', 'trekking', 'culture', 'nature', 'visit', 'content', 'seo'],
    source: 'region name',
  },
  loadUrl: (id) => `/api/regions/${id}?admin=true&view=form`,
};

/** Add / edit region form (one component for both pages). */
export default function RegionForm({ regionId = null }) {
  return <SchemaForm config={REGION_FORM} entityId={regionId} />;
}
