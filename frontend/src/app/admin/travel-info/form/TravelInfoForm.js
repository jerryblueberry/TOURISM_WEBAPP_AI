'use client';

import { useEffect, useState } from 'react';
import SchemaForm from '@/components/admin/schemaForm/SchemaForm';
import { TRAVEL_INFO_ENGINE, validateTravelInfo } from './schema';
import { categoryInfo } from '@/lib/travelInfoCategories';

/** Country options for the "Applies to" chips. */
function useTravelInfoRefs() {
  const [countries, setCountries] = useState([]);
  useEffect(() => {
    let cancelled = false;
    fetch('/api/countries?admin=true&limit=100&fields=options', { credentials: 'include' })
      .then((r) => r.json())
      .then((res) => {
        if (cancelled) return;
        const list = (res?.items || res?.data || []).map((c) => ({ value: c.id || c._id, label: c.name }));
        setCountries(list.sort((a, b) => String(a.label).localeCompare(String(b.label))));
      })
      .catch(() => !cancelled && setCountries([]));
    return () => {
      cancelled = true;
    };
  }, []);
  return { refs: { country: countries } };
}

const TRAVEL_INFO_FORM = {
  singular: 'guide',
  plural: 'Travel info',
  apiPath: '/api/travel-info',
  listHref: '/admin/travel-info',
  galleryEntity: 'travelInfo',
  engine: TRAVEL_INFO_ENGINE,
  validate: validateTravelInfo,
  nameField: 'title',
  slugField: 'slug',
  maxGalleryImages: 20,
  describeNew: 'Write a travel guide (visa, permits, health, packing…). You can add French text with the EN / FR switch.',
  describeEdit: (name) => `Editing ${name || 'guide'}. Changes are saved when you press Update.`,
  emptyHint: 'Fill in the title to get started',
  useRefs: useTravelInfoRefs,
  translationContext: (data) =>
    `Practical travel information guide "${data.title || 'a guide'}" (category: ${categoryInfo(data.category).label}) for travellers booking Himalayan treks and tours`,
};

/** Add / edit travel guide form (one component for both pages). */
export default function TravelInfoForm({ guideId = null }) {
  return <SchemaForm config={TRAVEL_INFO_FORM} entityId={guideId} />;
}
