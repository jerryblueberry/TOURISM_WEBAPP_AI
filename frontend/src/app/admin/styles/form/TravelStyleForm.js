'use client';

import { useEffect } from 'react';
import SchemaForm from '@/components/admin/schemaForm/SchemaForm';
import { TRAVEL_STYLE_ENGINE, validateTravelStyle } from './schema';
import { STYLE_SUGGESTIONS, styleCategoryLabel } from '@/lib/travelStyleCategories';

/** "Add style" opened from a suggestion (?template=slug) starts with its name, URL, category and description. */
function useTravelStyleRefs({ search, isEdit, setFormData }) {
  const template = search.get('template');
  useEffect(() => {
    if (isEdit || !template) return;
    const suggestion = STYLE_SUGGESTIONS.find((s) => s.slug === template);
    if (!suggestion) return;
    setFormData((prev) =>
      prev.name || prev.slug
        ? prev
        : {
            ...prev,
            name: suggestion.name,
            slug: suggestion.slug,
            category: suggestion.category,
            icon: suggestion.icon,
            description: suggestion.description,
            hero: { ...prev.hero, title: suggestion.name },
          }
    );
  }, [isEdit, template, setFormData]);
  return { refs: {} };
}

const TRAVEL_STYLE_FORM = {
  singular: 'style',
  plural: 'Styles',
  apiPath: '/api/travel-styles',
  listHref: '/admin/styles',
  galleryEntity: 'travelStyle',
  engine: TRAVEL_STYLE_ENGINE,
  validate: validateTravelStyle,
  nameField: 'name',
  slugField: 'slug',
  maxGalleryImages: 20,
  describeNew: 'Create a travel style, a way of grouping treks and tours such as "Peak Climbing". Enter the name, then draft each tab from it. French text is added with the EN / FR switch.',
  describeEdit: (name) => `Editing ${name || 'style'}. Draft a tab from the style name, then press Update to save.`,
  emptyHint: 'Fill in the name to get started',
  useRefs: useTravelStyleRefs,
  translationContext: (data) =>
    `Travel style "${data.name || 'a travel style'}" (category: ${styleCategoryLabel(data.category)}) offered by a Himalayan trekking company, used to group treks and tours`,
  // Public pages cache styles for up to an hour; refresh them (and the site menu) after a save.
  revalidate: (data) => ({
    tags: ['travel-styles', 'menu', ...(data.slug ? [`travel-style-${data.slug}`] : [])],
    paths: ['/travel-styles', ...(data.slug ? [`/styles/${data.slug}`] : [])],
  }),
  // One tab at a time. Photos, icons, and status stay manual. The draft stays on the form until Create or Update.
  aiFill: {
    endpoint: '/api/travel-styles/admin/fill-tab',
    tabs: ['basic', 'header', 'highlights', 'faqs', 'seo'],
    source: 'style name',
  },
};

/** Add / edit travel style form (one component for both pages). */
export default function TravelStyleForm({ styleId = null }) {
  return <SchemaForm config={TRAVEL_STYLE_FORM} entityId={styleId} />;
}
