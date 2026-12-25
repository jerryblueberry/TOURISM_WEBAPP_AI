'use client';

import SchemaForm from '@/components/admin/schemaForm/SchemaForm';
import { trekPublicPath } from '@/lib/trekPaths';
import { ADVANCED_ENGINE, validateAdvanced } from './advancedSchema';
import TrekSubnav, { viewPublicPage, revalidateTrek } from './TrekSubnav';

/** Same flat engine as the other forms; adds the page address for "View" and cache refresh. */
const engine = {
  ...ADVANCED_ENGINE,
  buildFormData: (source) => ({
    ...ADVANCED_ENGINE.buildFormData(source),
    title: source?.title || '',
    slug: source?.slug || '',
    publicPath: trekPublicPath(source) || '',
    itineraryDayCount: source?._count?.itineraryDays ?? (Array.isArray(source?.itineraryDays) ? source.itineraryDays.length : undefined),
  }),
};

const ADVANCED_FORM = {
  singular: 'trek',
  plural: 'Treks',
  apiPath: '/api/treks',
  listHref: '/admin/treks',
  galleryEntity: 'trek',
  noGallery: true,
  stay: true,
  engine,
  validate: validateAdvanced,
  nameField: 'title',
  slugField: 'slug',
  editTitle: 'Edit trek',
  saveLabelEdit: 'Save details',
  describeEdit: (name) => `More details for ${name || 'this trek'}: profile, seasons, stay, health, gear, culture and permits. Changes are saved when you press Save.`,
  emptyHint: '',
  Subnav: (props) => <TrekSubnav {...props} active="details" />,
  extraActions: viewPublicPage,
  revalidate: revalidateTrek,
  translationContext: (data) => `Himalayan trek "${data.title || 'a trek'}" offered by a trekking company: practical travel information`,
  // One tab at a time. Files, map links, and listing flags stay manual.
  aiFill: {
    endpoint: '/api/treks/admin/fill-tab',
    tabs: ['profile', 'seasons', 'stay', 'transport', 'health', 'gear', 'culture', 'booking'],
    source: 'trek title',
  },
  loadUrl: (id) => `/api/treks/${id}?admin=true&view=form`,
};

/** "More details" page: every trek section that is not on Core details. */
export default function TrekAdvancedForm({ trekId }) {
  return <SchemaForm config={ADVANCED_FORM} entityId={trekId} />;
}
