'use client';

import { useEffect, useState } from 'react';
import SchemaForm from '@/components/admin/schemaForm/SchemaForm';
import { REGION_ENGINE, validateRegion } from './schema';

/** Option lists for the form: countries, plus the `?country=slug` preset from the countries list. */
function useRegionRefs({ search, isEdit, setFormData }) {
  const [countries, setCountries] = useState([]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/countries?admin=true&limit=100&fields=options', { credentials: 'include' })
      .then((r) => r.json())
      .then((result) => {
        if (cancelled) return;
        const list = (result.items || result.data || []).map((c) => ({ value: c.id || c._id, label: c.name, slug: c.slug }));
        setCountries(list.sort((a, b) => a.label.localeCompare(b.label)));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // New region opened from a country's "Regions" link: preselect that country.
  const presetCountry = search.get('country');
  useEffect(() => {
    if (isEdit || !presetCountry || !countries.length) return;
    const match = countries.find((c) => c.slug === presetCountry);
    if (match) setFormData((prev) => (prev.countryId ? prev : { ...prev, countryId: match.value }));
  }, [isEdit, presetCountry, countries, setFormData]);

  return { refs: { country: countries } };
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
  describeNew: 'Create a trekking region and link it to a country. You can add French text with the EN / FR switch.',
  describeEdit: (name) => `Editing ${name || 'region'}. Changes are saved when you press Update.`,
  emptyHint: 'Fill in the name and country to get started',
  useRefs: useRegionRefs,
  translationContext: (data, refs) => {
    const country = refs.country?.find((c) => c.value === data.countryId)?.label;
    return `Region profile for ${data.name || 'a Himalayan region'}${country ? ` in ${country}` : ''}`;
  },
};

/** Add / edit region form (one component for both pages). */
export default function RegionForm({ regionId = null }) {
  return <SchemaForm config={REGION_FORM} entityId={regionId} />;
}
