'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import SchemaForm from '@/components/admin/schemaForm/SchemaForm';
import TrekSubnav from './TrekSubnav';
import { TREK_ENGINE, validateTrek } from './schema';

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

/** Option lists: countries, regions of the chosen country, travel styles. */
function useTrekRefs({ formData, search, isEdit, setFormData }) {
  const countries = useOptions('/api/countries?admin=true&limit=100&fields=options', 'name');
  const regions = useOptions(formData.countryId ? `/api/regions?admin=true&limit=100&fields=options&countryId=${formData.countryId}` : null, 'name');
  const styles = useOptions('/api/travel-styles?admin=true&limit=100&fields=options', 'name');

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
      region: regions.options,
      regionLoading: regions.loading,
      travelStyle: styles.options.map((s) => ({ value: s.slug, label: s.label })),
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
  engine: TREK_ENGINE,
  validate: validateTrek,
  nameField: 'title',
  slugField: 'slug',
  maxGalleryImages: 40,
  describeNew: 'Create a trek. Add the day-by-day itinerary next. French text is added with the EN / FR switch.',
  describeEdit: (name) => `Editing ${name || 'trek'}. Changes are saved when you press Update.`,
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
  translationContext: (data, refs) => {
    const country = refs.country?.find((c) => c.value === data.countryId)?.label;
    return `Himalayan trek "${data.title || 'a trek'}"${country ? ` in ${country}` : ''} offered by a trekking company`;
  },
};

/** Add / edit trek form (one component for both pages). */
export default function TrekForm({ trekId = null }) {
  return <SchemaForm config={TREK_FORM} entityId={trekId} />;
}
