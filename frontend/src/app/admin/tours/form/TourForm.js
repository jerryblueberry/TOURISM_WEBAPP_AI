'use client';

import { useEffect, useState } from 'react';
import SchemaForm from '@/components/admin/schemaForm/SchemaForm';
import { TOUR_ENGINE, validateTour } from './schema';

const asOptions = (res, label) =>
  (res?.items || res?.data || []).map((x) => ({ value: x.id || x._id, label: x[label] || x.name || x.title, slug: x.slug }));

/** Fetches one option list; clears it (without a request) when `url` is null. */
function useOptions(url, label) {
  const [state, setState] = useState({ url: null, options: [] });
  useEffect(() => {
    if (!url) return undefined;
    let cancelled = false;
    fetch(url, { credentials: 'include' })
      .then((r) => r.json())
      .then((res) => {
        if (!cancelled) setState({ url, options: asOptions(res, label).sort((a, b) => String(a.label).localeCompare(String(b.label))) });
      })
      .catch(() => !cancelled && setState({ url, options: [] }));
    return () => {
      cancelled = true;
    };
  }, [url, label]);
  const ready = url ? state.url === url : true;
  return { options: url && state.url === url ? state.options : [], loading: Boolean(url) && !ready };
}

/** Option lists: countries, regions of the chosen country, treks of the chosen region, travel styles. */
function useTourRefs({ formData, search, isEdit, setFormData }) {
  const countries = useOptions('/api/countries?admin=true&limit=100&fields=options', 'name');
  const regions = useOptions(formData.countryId ? `/api/regions?admin=true&limit=100&fields=options&countryId=${formData.countryId}` : null, 'name');
  const treks = useOptions(formData.regionId ? `/api/treks?admin=true&limit=100&fields=options&regionId=${formData.regionId}` : null, 'title');
  const styles = useOptions('/api/travel-styles?admin=true&limit=100&fields=options', 'name');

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
      region: regions.options,
      regionLoading: regions.loading,
      trek: treks.options,
      trekLoading: treks.loading,
      travelStyle: styles.options.map((s) => ({ value: s.slug, label: s.label })),
    },
  };
}

/** Changing a parent location clears the children that no longer belong to it. */
function cascade(prev, next, path) {
  if (path === 'countryId' && prev.countryId !== next.countryId) return { ...next, regionId: '', trekId: '' };
  if (path === 'regionId' && prev.regionId !== next.regionId) return { ...next, trekId: '' };
  return next;
}

const TOUR_FORM = {
  singular: 'tour',
  plural: 'Tours',
  apiPath: '/api/tours',
  listHref: '/admin/tours',
  galleryEntity: 'tour',
  engine: TOUR_ENGINE,
  validate: validateTour,
  nameField: 'title',
  slugField: 'slug',
  maxGalleryImages: 40,
  describeNew: 'Create a tour or package. You can add French text with the EN / FR switch.',
  describeEdit: (name) => `Editing ${name || 'tour'}. Changes are saved when you press Update.`,
  emptyHint: 'Fill in the title to get started',
  useRefs: useTourRefs,
  cascade,
  translationContext: (data, refs) => {
    const country = refs.country?.find((c) => c.value === data.countryId)?.label;
    return `Travel ${data.type || 'tour'} "${data.title || 'a Himalayan tour'}"${country ? ` in ${country}` : ''} offered by a trekking company`;
  },
};

/** Add / edit tour form (one component for both pages). */
export default function TourForm({ tourId = null }) {
  return <SchemaForm config={TOUR_FORM} entityId={tourId} />;
}
