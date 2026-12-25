'use client';

import { useEffect } from 'react';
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

const REGION_FORM = {
  singular: 'region',
  plural: 'Regions',
  apiPath: '/api/regions',
  listHref: '/admin/regions',
  galleryEntity: 'region',
  engine: REGION_ENGINE,
  validate: validateRegion,
  nameField: 'name',
  slugField: 'slug',
  describeNew: 'Create a trekking region. Enter the name, choose the country, then draft each tab from the name. French text is added with the EN / FR switch.',
  describeEdit: (name) => `Editing ${name || 'region'}. Draft a tab from the region name, then press Update to save.`,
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
