import {
  MapPin,
  Camera,
  Map as MapIcon,
  Route,
  Thermometer,
  Mountain,
  Landmark,
  Trees,
  Compass,
  FileText,
  Search,
  Settings,
} from 'lucide-react';
import { getAt, isBlank, MONTHS, MONTHS_FR } from './paths';
import createSchemaEngine from '@/components/admin/schemaForm/engine';
import { changedTrekMedia, storedTrekMedia } from '@/lib/trekMediaForm';

/**
 * Single source of truth for the Region form.
 *
 * Every tab is described once here. The same description drives:
 *   - the English / French field renderer        (FieldRenderer.js)
 *   - the empty form + API <-> form conversion   (buildInitialData / buildFormData / toPayload)
 *   - client-side validation and error -> tab    (validateRegion / tabOfPath)
 *   - the AI translation plan                    (schemaForm/translation.js)
 *
 * Field types
 *   text | textarea | number | select | checkbox | list (string[]) | months (month chips)
 *   rows (array of objects described by `fields`) | image | gallery (handled by the form)
 *
 * `translate`
 *   'ai'     sent to /api/translate (EN -> FR) and editable on the FR side
 *   'months' month names mapped to French without calling the AI
 *   (omitted) language-neutral: shown on the EN side only
 */

const f = (path, label, type, extra = {}) => ({ path, label, type, ...extra });

export const ACCESSIBILITY_OPTIONS = [
  { value: 'easy', label: 'Easy: road access' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'challenging', label: 'Challenging' },
  { value: 'difficult', label: 'Difficult / remote' },
];

export const STATUS_OPTIONS = [
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'ARCHIVED', label: 'Archived' },
];

export const CONTENT_STATUS_OPTIONS = [
  { value: 'complete', label: 'Complete' },
  { value: 'partial', label: 'Partial' },
  { value: 'needs-update', label: 'Needs update' },
];

const temperature = (season, label) => [
  f(`weather.temperature.${season}.min`, `${label} low (°C)`, 'number', { step: 1 }),
  f(`weather.temperature.${season}.max`, `${label} high (°C)`, 'number', { step: 1 }),
];

const priceRange = (tier, label) => [
  f(`accommodation.priceRange.${tier}.min`, `${label} from (USD / night)`, 'number', { min: 0 }),
  f(`accommodation.priceRange.${tier}.max`, `${label} to (USD / night)`, 'number', { min: 0 }),
];

/* -------------------------------------------------------------------------- */

export const REGION_TABS = [
  {
    id: 'basic',
    label: 'Basics',
    icon: MapPin,
    title: 'Basic information',
    description: 'Name, URL, country, summary and the hero image. Name and country are required.',
    badge: 'Required',
    sections: [
      {
        columns: 2,
        fields: [
          f('name', 'Region name', 'text', { required: true, translate: 'ai', placeholder: 'e.g. Everest Region' }),
          f('slug', 'URL slug', 'text', {
            required: true,
            placeholder: 'e.g. everest-region',
            hint: 'Used in the page address (/country/slug) for every language. Lowercase letters, numbers and hyphens.',
          }),
          f('countryId', 'Country', 'country', { required: true }),
          f('tags', 'Tags', 'list', {
            translate: 'ai',
            placeholder: 'e.g. Sherpa culture',
            hint: 'Short labels used for search and filtering.',
            addLabel: 'Add tag',
          }),
        ],
      },
      {
        fields: [
          f('shortDescription', 'Short description', 'textarea', {
            translate: 'ai',
            rows: 2,
            placeholder: 'One or two sentences shown on region cards',
            maxLength: 300,
          }),
          f('description', 'Full description', 'textarea', {
            translate: 'ai',
            rows: 6,
            placeholder: 'What makes this region special',
          }),
          f('image', 'Hero image', 'image', { folder: 'regions', folderBy: 'slug', placeholder: 'Upload the region hero image' }),
        ],
      },
      {
        columns: 2,
        fields: [
          f('videoUrl', 'Video URL', 'text', { placeholder: 'YouTube / Vimeo link' }),
          f('panoramaUrl', '360° panorama URL', 'text', { placeholder: 'https://…' }),
        ],
      },
    ],
  },
  {
    id: 'gallery',
    label: 'Gallery',
    icon: Camera,
    title: 'Photo gallery',
    description: 'Photographs on the region page. The large photo at the top is set under Basics.',
    neutral: true,
    kind: 'gallery',
    sections: [],
  },
  {
    id: 'geography',
    label: 'Geography',
    icon: MapIcon,
    title: 'Geography',
    description: 'Location, size, elevation, neighbours and landscape.',
    sections: [
      {
        title: 'Location & size',
        columns: 3,
        fields: [
          f('coordinates.lat', 'Latitude', 'number', { step: 'any', min: -90, max: 90, placeholder: '27.9881' }),
          f('coordinates.lng', 'Longitude', 'number', { step: 'any', min: -180, max: 180, placeholder: '86.9250' }),
          f('area', 'Area (km²)', 'number', { min: 0 }),
          f('altitude.min', 'Lowest altitude (m)', 'number', { min: -500, max: 9000 }),
          f('altitude.max', 'Highest altitude (m)', 'number', { min: -500, max: 9000 }),
          f('altitude.average', 'Average altitude (m)', 'number', { min: -500, max: 9000 }),
        ],
      },
      {
        title: 'Landscape',
        fields: [
          f('boundaries', 'Boundaries', 'list', {
            translate: 'ai',
            placeholder: 'e.g. North: Tibet (China)',
            addLabel: 'Add boundary',
          }),
          f('topography.terrain', 'Terrain', 'list', { translate: 'ai', placeholder: 'e.g. Alpine ridges', addLabel: 'Add terrain' }),
          f('topography.ecosystems', 'Ecosystems', 'list', { translate: 'ai', placeholder: 'e.g. Rhododendron forest', addLabel: 'Add ecosystem' }),
          f('topography.geologicalFeatures', 'Geological features', 'list', {
            translate: 'ai',
            placeholder: 'e.g. Khumbu Glacier',
            addLabel: 'Add feature',
          }),
        ],
      },
    ],
  },
  {
    id: 'access',
    label: 'Access',
    icon: Route,
    title: 'Access & transport',
    description: 'How visitors get here, entry points and typical travel times.',
    sections: [
      {
        columns: 2,
        fields: [
          f('accessibility', 'Accessibility', 'select', { options: ACCESSIBILITY_OPTIONS }),
          f('roadAccess', 'Road access', 'select', {
            options: [
              { value: 'excellent', label: 'Excellent' },
              { value: 'good', label: 'Good' },
              { value: 'fair', label: 'Fair' },
              { value: 'poor', label: 'Poor' },
              { value: 'none', label: 'None (trail only)' },
            ],
          }),
          f('travelTime.fromCapital', 'Travel time from the capital', 'text', { translate: 'ai', placeholder: 'e.g. 30 min flight to Lukla' }),
          f('travelTime.fromAirport', 'Travel time from the airport', 'text', { translate: 'ai' }),
          f('travelTime.fromRoadhead', 'Travel time from the roadhead', 'text', { translate: 'ai' }),
        ],
      },
      {
        fields: [
          f('publicTransport', 'Public transport', 'list', { translate: 'ai', placeholder: 'e.g. Daily bus from Kathmandu', addLabel: 'Add option' }),
          f('accessPoints', 'Access points', 'rows', {
            addLabel: 'Add access point',
            itemLabel: 'Access point',
            translate: 'ai',
            fields: [
              { key: 'name', label: 'Name', type: 'text', translate: 'ai', placeholder: 'e.g. Lukla Airport' },
              {
                key: 'type',
                label: 'Type',
                type: 'select',
                options: ['Airport', 'Roadhead', 'Trailhead', 'Border crossing', 'Other'],
              },
              { key: 'description', label: 'Details', type: 'textarea', translate: 'ai', span: 2 },
            ],
          }),
        ],
      },
    ],
  },
  {
    id: 'climate',
    label: 'Climate',
    icon: Thermometer,
    title: 'Climate & weather',
    description: 'General climate, best months, seasonal temperatures, rainfall and seasons.',
    sections: [
      {
        fields: [
          f('climate', 'General climate', 'textarea', {
            translate: 'ai',
            rows: 3,
            placeholder: 'e.g. Subtropical in the valleys, alpine above 4,000 m',
          }),
          f('bestMonths', 'Best months to visit', 'months', { translate: 'months' }),
        ],
      },
      {
        title: 'Temperatures (°C)',
        columns: 4,
        fields: [
          ...temperature('spring', 'Spring'),
          ...temperature('summer', 'Summer'),
          ...temperature('autumn', 'Autumn'),
          ...temperature('winter', 'Winter'),
        ],
      },
      {
        title: 'Rain, snow & wind',
        columns: 2,
        fields: [
          f('weather.rainfall.annual', 'Annual rainfall', 'text', { placeholder: 'e.g. 1,200 mm' }),
          f('weather.rainfall.monsoon', 'Monsoon', 'text', { translate: 'ai', placeholder: 'e.g. June to September, heavy rain' }),
          f('weather.rainfall.dryPeriod', 'Dry period', 'text', { translate: 'ai', placeholder: 'e.g. October to May' }),
          f('weather.snowfall.amount', 'Snowfall', 'text', { translate: 'ai', placeholder: 'e.g. Heavy above 4,000 m' }),
          f('weather.snowfall.months', 'Snow months', 'months', { translate: 'months', span: 2 }),
          f('weather.windPatterns', 'Wind patterns', 'textarea', { translate: 'ai', rows: 2, span: 2 }),
        ],
      },
      {
        fields: [
          f('seasons', 'Seasons', 'rows', {
            addLabel: 'Add season',
            itemLabel: 'Season',
            translate: 'ai',
            fields: [
              { key: 'name', label: 'Season name', type: 'text', translate: 'ai', placeholder: 'e.g. Autumn' },
              {
                key: 'suitability',
                label: 'Suitability',
                type: 'select',
                options: [
                  { value: 'excellent', label: 'Excellent' },
                  { value: 'good', label: 'Good' },
                  { value: 'fair', label: 'Fair' },
                  { value: 'poor', label: 'Poor' },
                ],
                default: 'good',
              },
              { key: 'months', label: 'Months', type: 'months', translate: 'months', span: 2 },
              { key: 'conditions', label: 'Conditions', type: 'textarea', translate: 'ai', span: 2 },
            ],
          }),
        ],
      },
    ],
  },
  {
    id: 'trekking',
    label: 'Trekking',
    icon: Mountain,
    title: 'Trekking & safety',
    description: 'Difficulty, permits, guides and the main risks.',
    sections: [
      {
        columns: 2,
        fields: [
          f('trekking.difficulty', 'Overall difficulty', 'select', {
            options: [
              { value: 'easy', label: 'Easy' },
              { value: 'moderate', label: 'Moderate' },
              { value: 'challenging', label: 'Challenging' },
              { value: 'strenuous', label: 'Strenuous' },
            ],
          }),
          f('trekking.safety.level', 'Safety level', 'select', {
            options: [
              { value: 'safe', label: 'Safe' },
              { value: 'moderate', label: 'Moderate' },
              { value: 'caution', label: 'Caution required' },
              { value: 'high-risk', label: 'High risk' },
            ],
          }),
          f('trekking.trailConditions', 'Trail conditions', 'textarea', { translate: 'ai', rows: 3, span: 2 }),
          f('trekking.guides.required', 'A guide is required', 'checkbox'),
          f('trekking.guides.recommended', 'A guide is recommended', 'checkbox'),
          f('trekking.guides.availability', 'Guide availability', 'text', { translate: 'ai', span: 2 }),
        ],
      },
      {
        fields: [
          f('trekking.terrainTypes', 'Terrain types', 'list', { translate: 'ai', placeholder: 'e.g. Glacial moraine', addLabel: 'Add terrain type' }),
          f('trekking.permits', 'Permits', 'list', { translate: 'ai', placeholder: 'e.g. Sagarmatha National Park permit', addLabel: 'Add permit' }),
          f('trekking.safety.risks', 'Risks', 'list', { translate: 'ai', placeholder: 'e.g. Altitude sickness', addLabel: 'Add risk' }),
          f('trekking.safety.precautions', 'Precautions', 'list', { translate: 'ai', placeholder: 'e.g. Acclimatise with rest days', addLabel: 'Add precaution' }),
        ],
      },
    ],
  },
  {
    id: 'culture',
    label: 'Culture',
    icon: Landmark,
    title: 'Culture & communities',
    description: 'People, languages, religion, traditions and cultural sites.',
    sections: [
      {
        columns: 2,
        fields: [
          f('culture.ethnicGroups', 'Ethnic groups', 'list', { translate: 'ai', addLabel: 'Add group' }),
          f('culture.languages', 'Languages', 'list', { translate: 'ai', addLabel: 'Add language' }),
          f('culture.religions', 'Religions', 'list', { translate: 'ai', addLabel: 'Add religion' }),
          f('culture.traditions', 'Traditions', 'list', { translate: 'ai', addLabel: 'Add tradition' }),
          f('culture.festivals', 'Festivals', 'list', { translate: 'ai', addLabel: 'Add festival' }),
          f('culture.culturalSites', 'Cultural sites', 'list', { translate: 'ai', addLabel: 'Add site' }),
          f('culture.localCustoms', 'Local customs & etiquette', 'list', { translate: 'ai', addLabel: 'Add custom', span: 2 }),
        ],
      },
      {
        fields: [
          f('communities', 'Communities', 'rows', {
            addLabel: 'Add community',
            itemLabel: 'Community',
            translate: 'ai',
            fields: [
              { key: 'name', label: 'Name', type: 'text', translate: 'ai' },
              { key: 'description', label: 'About', type: 'textarea', translate: 'ai', span: 2 },
            ],
          }),
        ],
      },
    ],
  },
  {
    id: 'nature',
    label: 'Nature',
    icon: Trees,
    title: 'Nature & wildlife',
    description: 'Peaks, lakes, passes, wildlife, protected areas and plants.',
    sections: [
      {
        title: 'Natural features',
        columns: 2,
        fields: [
          f('naturalFeatures.peaks', 'Peaks', 'list', { translate: 'ai', addLabel: 'Add peak' }),
          f('naturalFeatures.lakes', 'Lakes', 'list', { translate: 'ai', addLabel: 'Add lake' }),
          f('naturalFeatures.glaciers', 'Glaciers', 'list', { translate: 'ai', addLabel: 'Add glacier' }),
          f('naturalFeatures.passes', 'Passes', 'list', { translate: 'ai', addLabel: 'Add pass' }),
          f('naturalFeatures.valleys', 'Valleys', 'list', { translate: 'ai', addLabel: 'Add valley' }),
        ],
      },
      {
        title: 'Wildlife',
        columns: 2,
        fields: [
          f('wildlife.mammals', 'Mammals', 'list', { translate: 'ai', addLabel: 'Add mammal' }),
          f('wildlife.birds', 'Birds', 'list', { translate: 'ai', addLabel: 'Add bird' }),
          f('wildlife.endemic', 'Endemic species', 'list', { translate: 'ai', addLabel: 'Add species' }),
          f('wildlife.endangered', 'Endangered species', 'list', { translate: 'ai', addLabel: 'Add species' }),
          f('wildlife.nationalParks', 'National parks', 'list', { translate: 'ai', addLabel: 'Add park' }),
          f('wildlife.protectedAreas', 'Protected areas', 'list', { translate: 'ai', addLabel: 'Add area' }),
          f('wildlife.conservation', 'Conservation', 'textarea', { translate: 'ai', rows: 3, span: 2 }),
        ],
      },
      {
        title: 'Plants',
        columns: 2,
        fields: [
          f('flora.vegetation', 'Vegetation', 'list', { translate: 'ai', addLabel: 'Add vegetation' }),
          f('flora.rarePlants', 'Rare plants', 'list', { translate: 'ai', addLabel: 'Add plant' }),
          f('flora.medicinalPlants', 'Medicinal plants', 'list', { translate: 'ai', addLabel: 'Add plant' }),
          f('flora.treeline', 'Treeline', 'text', { translate: 'ai', placeholder: 'e.g. Around 4,000 m' }),
        ],
      },
    ],
  },
  {
    id: 'visit',
    label: 'Visit',
    icon: Compass,
    title: 'Visitor information',
    description: 'Activities, attractions, accommodation, facilities and crowd levels.',
    sections: [
      {
        title: 'Activities',
        columns: 2,
        fields: [
          f('activities.trekking', 'Trekking', 'list', { translate: 'ai', addLabel: 'Add activity' }),
          f('activities.climbing', 'Climbing', 'list', { translate: 'ai', addLabel: 'Add activity' }),
          f('activities.cultural', 'Cultural', 'list', { translate: 'ai', addLabel: 'Add activity' }),
          f('activities.adventure', 'Adventure', 'list', { translate: 'ai', addLabel: 'Add activity' }),
          f('activities.relaxation', 'Relaxation', 'list', { translate: 'ai', addLabel: 'Add activity' }),
        ],
      },
      {
        title: 'Attractions',
        fields: [
          f('attractions', 'Attractions', 'rows', {
            addLabel: 'Add attraction',
            itemLabel: 'Attraction',
            translate: 'ai',
            fields: [
              { key: 'name', label: 'Name', type: 'text', translate: 'ai' },
              { key: 'type', label: 'Type', type: 'text', translate: 'ai', placeholder: 'e.g. Monastery' },
              { key: 'description', label: 'Description', type: 'textarea', translate: 'ai', span: 2 },
            ],
          }),
        ],
      },
      {
        title: 'Accommodation',
        columns: 2,
        fields: [
          f('accommodation.types', 'Types', 'list', { translate: 'ai', placeholder: 'e.g. Teahouses', addLabel: 'Add type', span: 2 }),
          f('accommodation.availability', 'Availability', 'text', { translate: 'ai' }),
          f('accommodation.quality', 'Quality', 'text', { translate: 'ai' }),
          ...priceRange('budget', 'Budget'),
          ...priceRange('midRange', 'Mid-range'),
          ...priceRange('luxury', 'Luxury'),
        ],
      },
      {
        title: 'Facilities',
        columns: 2,
        fields: [
          f('facilities.communication', 'Communication', 'list', { translate: 'ai', addLabel: 'Add item' }),
          f('facilities.medical', 'Medical', 'list', { translate: 'ai', addLabel: 'Add item' }),
          f('facilities.supplies', 'Supplies', 'list', { translate: 'ai', addLabel: 'Add item' }),
          f('facilities.utilities', 'Utilities', 'list', { translate: 'ai', addLabel: 'Add item' }),
        ],
      },
      {
        title: 'Tourist flow',
        columns: 2,
        fields: [
          f('touristFlow.peakSeason', 'Peak season', 'text', { translate: 'ai' }),
          f('touristFlow.shoulderSeason', 'Shoulder season', 'text', { translate: 'ai' }),
          f('touristFlow.lowSeason', 'Low season', 'text', { translate: 'ai' }),
          f('touristFlow.crowdLevel', 'Crowd level', 'select', {
            options: [
              { value: 'low', label: 'Low' },
              { value: 'moderate', label: 'Moderate' },
              { value: 'high', label: 'High' },
              { value: 'very-high', label: 'Very high' },
            ],
          }),
        ],
      },
    ],
  },
  {
    id: 'content',
    label: 'Content',
    icon: FileText,
    title: 'Page content',
    description: 'Long-form copy for the region page, highlights and tips.',
    sections: [
      {
        fields: [
          f('content.overview', 'Overview', 'textarea', { translate: 'ai', rows: 6 }),
          f('content.history', 'History', 'textarea', { translate: 'ai', rows: 5 }),
          f('content.geography', 'Geography', 'textarea', { translate: 'ai', rows: 5 }),
          f('content.culture', 'Culture', 'textarea', { translate: 'ai', rows: 5 }),
          f('content.wildlife', 'Wildlife', 'textarea', { translate: 'ai', rows: 5 }),
          f('content.activities', 'Activities', 'textarea', { translate: 'ai', rows: 5 }),
          f('content.highlights', 'Highlights', 'list', { translate: 'ai', addLabel: 'Add highlight', placeholder: 'e.g. Everest Base Camp' }),
          f('content.tips', 'Travel tips', 'list', { translate: 'ai', addLabel: 'Add tip' }),
          f('content.transportation', 'Getting around', 'textarea', { translate: 'ai', rows: 4 }),
          f('content.accommodation', 'Where to stay', 'textarea', { translate: 'ai', rows: 4 }),
          f('content.dining', 'Food & drink', 'textarea', { translate: 'ai', rows: 4 }),
          f('content.shopping', 'Shopping', 'textarea', { translate: 'ai', rows: 3 }),
          f('content.photography', 'Photography', 'textarea', { translate: 'ai', rows: 3 }),
        ],
      },
    ],
  },
  {
    id: 'seo',
    label: 'SEO & links',
    icon: Search,
    title: 'Search & links',
    description: 'How the region appears in search results, plus official and reference websites.',
    sections: [
      {
        title: 'Search engines',
        fields: [
          f('meta.seoTitle', 'SEO title', 'text', {
            translate: 'ai',
            maxLength: 120,
            counter: 60,
            hint: 'Aim for 60 characters or fewer.',
          }),
          f('meta.seoDescription', 'SEO description', 'textarea', {
            translate: 'ai',
            rows: 3,
            maxLength: 320,
            counter: 160,
            hint: 'Aim for about 150 to 160 characters.',
          }),
          f('meta.keywords', 'Keywords', 'list', { translate: 'ai', addLabel: 'Add keyword', bulk: true }),
          f('meta.canonicalUrl', 'Canonical URL', 'text', { placeholder: 'https://…' }),
          f('meta.ogImage', 'Social share image URL', 'text', { placeholder: 'https://…' }),
        ],
      },
      {
        title: 'Links',
        columns: 2,
        fields: [
          f('externalLinks.officialWebsite', 'Official website', 'text', { placeholder: 'https://…' }),
          f('externalLinks.wikipedia', 'Wikipedia', 'text', { placeholder: 'https://en.wikipedia.org/wiki/…' }),
          f('externalLinks.weather', 'Weather forecast', 'text', { placeholder: 'https://…' }),
          f('externalLinks.maps', 'Maps', 'text', { placeholder: 'https://…' }),
          f('externalLinks.photos', 'Photos', 'text', { placeholder: 'https://…' }),
        ],
      },
    ],
  },
  {
    id: 'status',
    label: 'Status',
    icon: Settings,
    title: 'Status & visibility',
    description: 'Publishing state, visibility on the website and ordering.',
    neutral: true,
    sections: [
      {
        columns: 3,
        fields: [
          f('status', 'Status', 'select', { options: STATUS_OPTIONS }),
          f('contentStatus', 'Content status', 'select', { options: CONTENT_STATUS_OPTIONS }),
          f('priority', 'Priority', 'number', { min: 0, hint: 'Higher numbers are shown first.' }),
          f('order', 'Order', 'number', { min: 0 }),
          f('visible', 'Visible on the website', 'checkbox'),
          f('featured', 'Featured on the home page', 'checkbox'),
        ],
      },
    ],
  },
];

/* ---------------------------- defaults & conversion ---------------------------- */

const SELECT_DEFAULTS = {
  accessibility: 'moderate',
  roadAccess: 'good',
  'trekking.difficulty': 'moderate',
  'trekking.safety.level': 'safe',
  'touristFlow.crowdLevel': '',
  status: 'PUBLISHED',
  contentStatus: 'partial',
};

const engine = createSchemaEngine({
  tabs: REGION_TABS,
  extras: () => ({ gallery: [], customFields: {}, mediaDisplay: {}, savedMediaDisplay: {}, liveSlug: '', liveCountryId: '' }),
  defaultFor: (field) => {
    if (field.type === 'select' && field.path in SELECT_DEFAULTS) return SELECT_DEFAULTS[field.path];
    if (field.path === 'visible') return true;
    if (field.path === 'priority' || field.path === 'order') return 0;
    if (field.path === 'trekking.guides.recommended') return true;
    return undefined;
  },
  fromApi: (merged, region) => ({
    ...merged,
    gallery: Array.isArray(region?.gallery) ? region.gallery : [],
    mediaDisplay: storedTrekMedia(region),
    savedMediaDisplay: storedTrekMedia(region),
    // The address that works right now, for the "View" button
    liveSlug: region?.status === 'PUBLISHED' && region.visible !== false ? region.slug : '',
    liveCountryId: region?.countryId || region?.country?.id || '',
    countryId: region?.countryId || region?.country?.id || '',
    customFields: region?.customFields && typeof region.customFields === 'object' ? region.customFields : {},
  }),
  toApi: (payload, formData) => {
    const mediaDisplay = changedTrekMedia(formData, ['photos']);
    return {
      ...payload,
      ...(mediaDisplay.photos ? { mediaDisplay } : {}),
      gallery: Array.isArray(formData.gallery) ? formData.gallery : [],
    };
  },
});

export const { tabFields, allFields, buildInitialData, buildFormData, toPayload, tabOfPath, newRow } = engine;
export const TAB_BY_ID = engine.tabById;
export const REGION_ENGINE = engine;

/* --------------------------------- validation --------------------------------- */

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const isUrl = (v) => {
  try {
    const u = new URL(String(v));
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};
const URL_PATHS = new Set(['videoUrl', 'panoramaUrl', 'meta.canonicalUrl', 'meta.ogImage']);
const num = (v) => (v === '' || v === null || v === undefined ? null : Number(v));

/** Mirrors the API rules so most mistakes are caught before the request. Returns `{ path: message }`. */
export function validateRegion(data) {
  const errors = {};
  if (!String(data.name || '').trim()) errors.name = 'Enter the region name';
  if (!String(data.slug || '').trim()) errors.slug = 'Enter a URL slug';
  else if (!SLUG_RE.test(data.slug)) errors.slug = 'Use lowercase letters, numbers and single hyphens only';
  if (!data.countryId) errors.countryId = 'Choose a country';

  const lat = num(data.coordinates?.lat);
  const lng = num(data.coordinates?.lng);
  if (lat !== null && !(Number.isFinite(lat) && Math.abs(lat) <= 90)) errors['coordinates.lat'] = 'Latitude must be between -90 and 90';
  if (lng !== null && !(Number.isFinite(lng) && Math.abs(lng) <= 180)) errors['coordinates.lng'] = 'Longitude must be between -180 and 180';

  const area = num(data.area);
  if (area !== null && !(Number.isFinite(area) && area >= 0)) errors.area = 'Area must be a positive number';

  for (const key of ['min', 'max', 'average']) {
    const v = num(data.altitude?.[key]);
    if (v !== null && !(Number.isFinite(v) && v >= -500 && v <= 9000)) errors[`altitude.${key}`] = 'Enter metres between -500 and 9000';
  }
  const min = num(data.altitude?.min);
  const max = num(data.altitude?.max);
  if (!errors['altitude.max'] && min !== null && max !== null && min > max) {
    errors['altitude.max'] = 'Highest altitude must not be lower than the lowest';
  }

  for (const field of allFields().filter((x) => URL_PATHS.has(x.path) || x.path.startsWith('externalLinks.'))) {
    const v = getAt(data, field.path);
    if (!isBlank(v) && !isUrl(v)) errors[field.path] = 'Enter a full link starting with http:// or https://';
  }
  if ((data.meta?.seoTitle || '').length > 120) errors['meta.seoTitle'] = 'SEO title must be 120 characters or fewer';
  if ((data.meta?.seoDescription || '').length > 320) errors['meta.seoDescription'] = 'SEO description must be 320 characters or fewer';
  return errors;
}

export { MONTHS, MONTHS_FR };
