'use client';

import SchemaForm from '@/components/admin/schemaForm/SchemaForm';
import { trekPublicPath } from '@/lib/trekPaths';
import { ITINERARY_ENGINE, validateItinerary } from './itinerarySchema';
import TrekSubnav, { viewPublicPage, revalidateTrek } from './TrekSubnav';

const engine = {
  ...ITINERARY_ENGINE,
  buildFormData: (source) => ({ ...ITINERARY_ENGINE.buildFormData(source), publicPath: trekPublicPath(source) || '' }),
};

const ITINERARY_FORM = {
  singular: 'trek',
  plural: 'Treks',
  apiPath: '/api/treks',
  // Days and French text are replaced together in one request
  savePath: (id) => `/api/treks/${id}/itinerary`,
  saveMethod: 'PUT',
  listHref: '/admin/treks',
  galleryEntity: 'trek',
  noGallery: true,
  stay: true,
  engine,
  validate: validateItinerary,
  nameField: 'title',
  slugField: 'slug',
  editTitle: 'Edit trek',
  saveLabelEdit: 'Save itinerary',
  describeEdit: (name) => `Day-by-day plan for ${name || 'this trek'}. Changes are saved together when you press Save.`,
  emptyHint: '',
  Subnav: (props) => <TrekSubnav {...props} active="itinerary" />,
  extraActions: viewPublicPage,
  revalidate: revalidateTrek,
  translationContext: (data) => `Day-by-day itinerary of the Himalayan trek "${data.title || 'a trek'}" offered by a trekking company`,
  // Route map images stay manual. The day cards are drafted from the trek title.
  aiFill: {
    endpoint: '/api/treks/admin/fill-tab',
    tabs: ['days'],
  },
};

/** Itinerary page of a trek: the day cards (English and French) and the route map images. */
export default function TrekItineraryForm({ trekId }) {
  return <SchemaForm config={ITINERARY_FORM} entityId={trekId} />;
}
