import { Compass, CloudSun, BedDouble, Truck, HeartPulse, Backpack, Leaf, ClipboardCheck, Link2 } from 'lucide-react';
import { getAt, setAt, isBlank } from '@/components/admin/schemaForm/paths';
import createSchemaEngine from '@/components/admin/schemaForm/engine';

/**
 * "More details" form of a trek: every section that is NOT on the Core details form.
 * Nothing here is repeated there (title, slug, price, duration, highlights, FAQ, SEO, status … live in Core),
 * so a value has exactly one place to be edited. Same engine, tabs and EN / FR switch as Core details.
 *
 * Paths match what the public trek page reads (`equipment.required`, `health.medicalChecks`, `cultural.traditions` …),
 * and French text is saved under `translations.fr.<path>`, which `getTranslatedTrek` picks up unchanged.
 */

const f = (path, label, type, extra = {}) => ({ path, label, type, ...extra });
const list = (path, label, extra = {}) => f(path, label, 'list', { translate: 'ai', addLabel: `Add ${label.toLowerCase()}`, ...extra });
const text = (path, label, extra = {}) => f(path, label, 'text', { translate: 'ai', ...extra });
const area = (path, label, extra = {}) => f(path, label, 'textarea', { translate: 'ai', rows: 3, ...extra });

export const CATEGORY_OPTIONS = [
  { value: 'trekking', label: 'Trekking' },
  { value: 'climbing', label: 'Climbing' },
  { value: 'expedition', label: 'Expedition' },
  { value: 'cultural', label: 'Cultural' },
  { value: 'wildlife', label: 'Wildlife' },
  { value: 'adventure', label: 'Adventure' },
];
const TYPE_OPTIONS = [
  { value: 'teahouse', label: 'Teahouse' },
  { value: 'camping', label: 'Camping' },
  { value: 'lodge', label: 'Lodge' },
  { value: 'hybrid', label: 'Hybrid' },
];
const FITNESS_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'high', label: 'High' },
  { value: 'very-high', label: 'Very high' },
];
const ROUTE_OPTIONS = [
  { value: 'circular', label: 'Circular' },
  { value: 'linear', label: 'Linear' },
  { value: 'point-to-point', label: 'Point to point' },
];
const STANDARD_OPTIONS = [
  { value: 'basic', label: 'Basic' },
  { value: 'standard', label: 'Standard' },
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'luxury', label: 'Luxury' },
];
const SHARING_OPTIONS = [
  { value: 'private', label: 'Private room' },
  { value: 'twin', label: 'Twin sharing' },
  { value: 'shared', label: 'Shared room' },
  { value: 'dormitory', label: 'Dormitory' },
];
const RISK_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'high', label: 'High' },
  { value: 'extreme', label: 'Extreme' },
];

export const ADVANCED_TABS = [
  {
    id: 'profile',
    label: 'Trek profile',
    icon: Compass,
    title: 'Trek profile',
    description: 'How the trek is classified, plus the distance and pace figures hikers ask about.',
    neutral: true,
    sections: [
      {
        columns: 2,
        fields: [
          f('category', 'Category', 'select', { options: CATEGORY_OPTIONS, placeholder: 'Select a category' }),
          f('type', 'Lodging style', 'select', { options: TYPE_OPTIONS, placeholder: 'Select a style' }),
          f('fitnessLevel', 'Fitness level', 'select', { options: FITNESS_OPTIONS, placeholder: 'Select a level' }),
          f('technicalGrade', 'Technical grade', 'text', { placeholder: 'e.g. PD, AD (alpine grading)' }),
          f('routeType', 'Route type', 'select', { options: ROUTE_OPTIONS, placeholder: 'Select a route type' }),
        ],
      },
      {
        title: 'Distance & pace',
        columns: 3,
        fields: [
          f('totalDistance', 'Total distance (km)', 'number', { min: 0, max: 5000, step: 0.1 }),
          f('averageWalkingHours', 'Walking hours per day', 'number', { min: 0, max: 24, step: 0.5 }),
          f('restDays', 'Rest days', 'number', { min: 0, max: 100, step: 1 }),
          f('acclimatizationDays', 'Acclimatisation days', 'number', { min: 0, max: 100, step: 1 }),
          f('startingAltitude', 'Starting altitude (m)', 'number', { min: 0, max: 9000, step: 1 }),
          f('averageAltitude', 'Average altitude (m)', 'number', { min: 0, max: 9000, step: 1 }),
        ],
      },
      {
        title: 'Age range',
        columns: 3,
        fields: [
          f('ageRestriction.min', 'Minimum age', 'number', { min: 0, max: 120, step: 1 }),
          f('ageRestriction.max', 'Maximum age', 'number', { min: 0, max: 120, step: 1 }),
        ],
      },
    ],
  },
  {
    id: 'seasons',
    label: 'Seasons & weather',
    icon: CloudSun,
    title: 'Seasons & weather',
    description: 'When the trek runs best and what the weather is like.',
    sections: [
      {
        fields: [
          area('weatherConditions', 'Weather conditions', { rows: 4, placeholder: 'Typical temperatures, rain and snow along the route' }),
          list('bestSeason', 'Best seasons', { placeholder: 'e.g. Spring (March to May)' }),
          f('availableMonths', 'Months the trek runs', 'months', { translate: 'months' }),
          list('peakSeason', 'Peak season', { placeholder: 'e.g. October to November' }),
          list('offSeason', 'Off season', { placeholder: 'e.g. July to August (monsoon)' }),
        ],
      },
    ],
  },
  {
    id: 'stay',
    label: 'Stay & meals',
    icon: BedDouble,
    title: 'Accommodation & meals',
    description: 'Where travellers sleep and what they eat along the way.',
    sections: [
      {
        title: 'Accommodation',
        columns: 2,
        fields: [
          f('accommodation.standard', 'Standard', 'select', { options: STANDARD_OPTIONS, placeholder: 'Select a standard' }),
          f('accommodation.sharing', 'Room sharing', 'select', { options: SHARING_OPTIONS, placeholder: 'Select sharing' }),
          list('accommodation.types', 'Accommodation types', { placeholder: 'e.g. Teahouse, camping' }),
          list('accommodation.facilities', 'Facilities', { placeholder: 'e.g. Hot shower (paid)' }),
        ],
      },
      {
        title: 'Meals',
        fields: [
          f('meals.included', 'Meals included', 'list', { addLabel: 'Add meal', placeholder: 'e.g. Breakfast' }),
          list('meals.cuisine', 'Cuisine', { placeholder: 'e.g. Dal bhat' }),
          list('meals.dietaryOptions', 'Dietary options', { placeholder: 'e.g. Vegetarian, vegan' }),
          text('meals.waterAvailability', 'Drinking water'),
          text('meals.alcoholPolicy', 'Alcohol policy'),
        ],
      },
    ],
  },
  {
    id: 'transport',
    label: 'Transport & guide',
    icon: Truck,
    title: 'Transport, guide & porters',
    description: 'How travellers get to the trailhead and who walks with them.',
    sections: [
      {
        title: 'Transport',
        columns: 2,
        fields: [
          text('transportation.startLocation', 'Pick-up point', { placeholder: 'e.g. Kathmandu hotel' }),
          text('transportation.endLocation', 'Drop-off point', { placeholder: 'e.g. Kathmandu hotel' }),
          text('transportation.duration', 'Travel time', { placeholder: 'e.g. 8 hours by jeep' }),
          list('transportation.included', 'Transport included', { placeholder: 'e.g. Private jeep to the trailhead' }),
          list('transportation.vehicle', 'Vehicle types', { placeholder: 'e.g. Jeep, domestic flight' }),
        ],
      },
      {
        title: 'Guide & porters',
        columns: 2,
        fields: [
          f('guide.included', 'A guide is included', 'checkbox'),
          f('guide.porterIncluded', 'A porter is included', 'checkbox'),
          text('guide.ratio', 'Guide ratio', { placeholder: 'e.g. 1 guide per 6 trekkers' }),
          f('guide.porterRatio', 'Porter ratio', 'text', { placeholder: 'e.g. 1 porter per 2 trekkers' }),
          list('guide.qualifications', 'Guide qualifications', { placeholder: 'e.g. Licensed, first-aid trained' }),
          list('guide.language', 'Languages spoken', { placeholder: 'e.g. English, French' }),
        ],
      },
    ],
  },
  {
    id: 'health',
    label: 'Health & safety',
    icon: HeartPulse,
    title: 'Health, safety & insurance',
    description: 'What travellers should know before they go.',
    sections: [
      {
        title: 'Health',
        fields: [
          list('health.vaccinationsRequired', 'Required vaccinations'),
          list('health.vaccinationsRecommended', 'Recommended vaccinations'),
          area('health.medicalChecks', 'Medical checks'),
          area('health.altitudeSickness', 'Altitude sickness'),
          area('health.emergencyEvacuation', 'Emergency evacuation'),
        ],
      },
      {
        title: 'Safety',
        fields: [
          f('safety.riskLevel', 'Risk level', 'select', { options: RISK_OPTIONS, placeholder: 'Select a level' }),
          list('safety.hazards', 'Potential hazards'),
          list('safety.safetyMeasures', 'Safety measures'),
          area('safety.emergencyProcedures', 'Emergency procedures'),
          list('safety.communicationDevices', 'Communication devices'),
        ],
      },
      {
        title: 'Insurance',
        columns: 2,
        fields: [
          f('insurance.required', 'Insurance is required', 'checkbox'),
          f('insurance.recommended', 'Insurance is recommended', 'checkbox'),
          text('insurance.minimumCoverage', 'Minimum coverage', { placeholder: 'e.g. USD 100,000 with helicopter rescue' }),
          list('insurance.recommendations', 'Insurance advice', { span: 2 }),
        ],
      },
    ],
  },
  {
    id: 'gear',
    label: 'Gear & preparation',
    icon: Backpack,
    title: 'Equipment & preparation',
    description: 'What to bring and how to get ready.',
    sections: [
      {
        title: 'Equipment',
        fields: [
          list('equipment.provided', 'Provided by us', { placeholder: 'e.g. Sleeping bag, duffel bag' }),
          list('equipment.required', 'Required', { placeholder: 'e.g. Trekking boots' }),
          list('equipment.recommended', 'Recommended', { placeholder: 'e.g. Trekking poles' }),
          list('equipment.rentable', 'Available to rent', { placeholder: 'e.g. Down jacket' }),
          f('equipment.packingList', 'Packing list link', 'text', { placeholder: 'https://… (PDF or page)', hint: 'Shown as a "Download packing guide" button.' }),
        ],
      },
      {
        title: 'Preparation',
        fields: [
          list('content.preparation', 'Preparation tips'),
          list('content.training', 'Training advice'),
          area('content.expectations', 'What to expect', { rows: 4 }),
          area('content.photography', 'Photography', { rows: 4 }),
          area('content.sustainability', 'Responsible travel', { rows: 4 }),
        ],
      },
    ],
  },
  {
    id: 'culture',
    label: 'Culture & nature',
    icon: Leaf,
    title: 'Culture & environment',
    description: 'The people, traditions and nature travellers will meet.',
    sections: [
      {
        title: 'Culture',
        fields: [
          list('cultural.communities', 'Local communities'),
          list('cultural.languages', 'Languages'),
          list('cultural.traditions', 'Traditions'),
          list('cultural.etiquette', 'Etiquette'),
          list('cultural.culturalSites', 'Cultural sites'),
        ],
      },
      {
        title: 'Environment',
        fields: [
          list('environmental.ecosystem', 'Ecosystems'),
          list('environmental.wildlife', 'Wildlife'),
          list('environmental.flora', 'Flora'),
          area('environmental.conservation', 'Conservation', { rows: 4 }),
          list('environmental.leaveNoTrace', 'Leave no trace'),
        ],
      },
    ],
  },
  {
    id: 'booking',
    label: 'Permits & booking',
    icon: ClipboardCheck,
    title: 'Permits & booking',
    description: 'Permits travellers need and how booking works.',
    sections: [
      {
        fields: [
          f('permits', 'Permits', 'rows', {
            translate: 'ai',
            itemLabel: 'Permit',
            addLabel: 'Add permit',
            collapsible: true,
            fields: [
              { key: 'name', label: 'Permit name', type: 'text', translate: 'ai', placeholder: 'e.g. TIMS card' },
              { key: 'cost', label: 'Cost', type: 'text', placeholder: 'e.g. USD 20' },
              { key: 'issuer', label: 'Issued by', type: 'text', translate: 'ai', placeholder: 'e.g. TAAN' },
              { key: 'validityPeriod', label: 'Validity', type: 'text', translate: 'ai', placeholder: 'e.g. One trek' },
              { key: 'requirements', label: 'Requirements', type: 'list', translate: 'ai', addLabel: 'Add requirement', span: 2 },
            ],
          }),
        ],
      },
      {
        title: 'Booking',
        columns: 2,
        fields: [
          f('booking.leadTime', 'Book at least', 'text', { placeholder: 'e.g. 30 days before departure' }),
          f('booking.customizable', 'The trek can be customised', 'checkbox'),
          f('booking.privateGroupAvailable', 'Private groups available', 'checkbox'),
        ],
      },
    ],
  },
  {
    id: 'media',
    label: 'Documents & links',
    icon: Link2,
    title: 'Documents, links & listing',
    description: 'The detailed itinerary PDF, videos, maps and links shown on the trek page, and where the trek is listed. Empty fields stay hidden from visitors.',
    sections: [
      {
        title: 'Documents',
        fields: [
          f('detailedItineraryPdf', 'Detailed itinerary (PDF)', 'file', { folder: 'documents/treks', placeholder: 'Upload the detailed itinerary PDF', hint: 'Travellers can download it from the trek page.' }),
          f('videos', 'Video links (YouTube / Vimeo)', 'list', { addLabel: 'Add video link', placeholder: 'https://www.youtube.com/watch?v=…' }),
          f('maps', 'Map links', 'list', { addLabel: 'Add map link', placeholder: 'https://… route map or elevation profile' }),
        ],
      },
      {
        title: 'More links',
        columns: 2,
        fields: [
          f('externalLinks.video', 'Video', 'text', { placeholder: 'https://…' }),
          f('externalLinks.blog', 'Blog post', 'text', { placeholder: 'https://…' }),
          f('externalLinks.photos', 'Photo album', 'text', { placeholder: 'https://…' }),
          f('externalLinks.reviews', 'Reviews page', 'text', { placeholder: 'https://…' }),
          f('externalLinks.booking', 'Booking page', 'text', { placeholder: 'https://…' }),
        ],
      },
      {
        title: 'Listing',
        columns: 2,
        fields: [
          f('tags', 'Tags', 'list', { translate: 'ai', addLabel: 'Add tag', bulk: true }),
          f('popular', 'Mark as popular', 'checkbox'),
          f('trending', 'Mark as trending', 'checkbox'),
          f('order', 'Display order', 'number', { step: 1, hint: 'Lower numbers come first.' }),
          f('priority', 'Priority', 'number', { step: 1 }),
        ],
      },
    ],
  },
];

/* ---------------------------- defaults & conversion ---------------------------- */

/** Values stored as numbers (the form edits them as text). Empty stays empty so a value can be cleared. */
const NUMBER_PATHS = [
  'totalDistance',
  'averageWalkingHours',
  'restDays',
  'acclimatizationDays',
  'startingAltitude',
  'averageAltitude',
  'ageRestriction.min',
  'ageRestriction.max',
  'order',
  'priority',
];

const engine = createSchemaEngine({
  tabs: ADVANCED_TABS,
  toApi: (payload) => {
    let out = payload;
    for (const path of NUMBER_PATHS) {
      const v = getAt(out, path);
      if (v === undefined) continue;
      out = setAt(out, path, isBlank(v) ? '' : Number.isFinite(Number(v)) ? Number(v) : '');
    }
    return out;
  },
});

export const ADVANCED_ENGINE = engine;

/* --------------------------------- validation --------------------------------- */

const isUrl = (v) => {
  try {
    const u = new URL(String(v));
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
};
const linkOk = (v) => isBlank(v) || isUrl(v) || /^\/[^\s]*$/.test(String(v).trim());
const num = (v) => (v === '' || v === null || v === undefined ? null : Number(v));
const outside = (n, lo, hi) => n !== null && (!Number.isFinite(n) || n < lo || n > hi);

export function validateAdvanced(data) {
  const errors = {};
  const numbers = [
    ['totalDistance', 'Total distance', 0, 5000],
    ['averageWalkingHours', 'Walking hours per day', 0, 24],
    ['restDays', 'Rest days', 0, 100],
    ['acclimatizationDays', 'Acclimatisation days', 0, 100],
    ['startingAltitude', 'Starting altitude', 0, 9000],
    ['averageAltitude', 'Average altitude', 0, 9000],
    ['ageRestriction.min', 'Minimum age', 0, 120],
    ['ageRestriction.max', 'Maximum age', 0, 120],
  ];
  for (const [path, label, lo, hi] of numbers) {
    if (outside(num(getAt(data, path)), lo, hi)) errors[path] = `${label} must be a number between ${lo} and ${hi}`;
  }
  const a = num(getAt(data, 'ageRestriction.min'));
  const b = num(getAt(data, 'ageRestriction.max'));
  if (!errors['ageRestriction.max'] && a !== null && b !== null && a > b) errors['ageRestriction.max'] = 'Maximum age must not be lower than the minimum';

  for (const key of ['video', 'blog', 'photos', 'reviews', 'booking']) {
    if (!linkOk(getAt(data, `externalLinks.${key}`))) errors[`externalLinks.${key}`] = 'Enter a full link starting with http:// or https://';
  }
  if (!linkOk(getAt(data, 'equipment.packingList'))) errors['equipment.packingList'] = 'Enter a full link starting with http:// or https://';
  for (const key of ['videos', 'maps']) {
    if ((getAt(data, key) || []).some((u) => !linkOk(u))) errors[key] = 'Every entry must be a full link starting with http:// or https://';
  }
  return errors;
}
