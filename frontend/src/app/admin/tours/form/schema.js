import { Package, Camera, MapPin, DollarSign, ListChecks, CalendarDays, BedDouble, ScrollText, Search, Settings } from 'lucide-react';
import { getAt, isBlank } from '@/components/admin/schemaForm/paths';
import createSchemaEngine from '@/components/admin/schemaForm/engine';
import { changedTrekMedia, storedTrekMedia } from '@/lib/trekMediaForm';

/**
 * Single source of truth for the Tour form (same approach as the Region form).
 * The same description drives the EN / FR renderer, API <-> form conversion, client validation,
 * error -> tab mapping and the AI translation plan. Paths match the public tour page
 * (`price.amount`, `duration.days`, `seo.metaTitle` …) so French text saved under
 * `translations.fr.<path>` is picked up by `getTranslatedTour` without any extra mapping.
 */

const f = (path, label, type, extra = {}) => ({ path, label, type, ...extra });

export const TOUR_TYPE_OPTIONS = [
  { value: 'trek', label: 'Trek' },
  { value: 'tour', label: 'Tour' },
  { value: 'cultural', label: 'Cultural tour' },
  { value: 'wildlife', label: 'Wildlife' },
  { value: 'safari', label: 'Safari' },
  { value: 'package', label: 'Tour package' },
  { value: 'helicopter', label: 'Helicopter tour' },
  { value: 'honeymoon', label: 'Honeymoon package' },
  { value: 'lodge', label: 'Lodge / hotel package' },
  { value: 'expedition', label: 'Expedition' },
  { value: 'other', label: 'Other' },
];

export const DIFFICULTY_OPTIONS = ['Easy', 'Moderate', 'Challenging', 'Strenuous', 'Extreme', 'N/A'].map((d) => ({
  value: d,
  label: d === 'N/A' ? 'Not applicable' : d,
}));

export const CURRENCY_OPTIONS = ['USD', 'EUR', 'GBP', 'NPR'];
export const PRICE_PER_OPTIONS = [
  { value: 'person', label: 'Per person' },
  { value: 'group', label: 'Per group' },
  { value: 'package', label: 'Per package' },
];

export const STATUS_OPTIONS = [
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'ARCHIVED', label: 'Archived' },
];

export const TOUR_TABS = [
  {
    id: 'basic',
    label: 'Basics',
    icon: Package,
    title: 'Basic information',
    description: 'Title, URL, type, summary and the hero image. Title and URL are required.',
    badge: 'Required',
    sections: [
      {
        columns: 2,
        fields: [
          f('title', 'Tour title', 'text', { required: true, translate: 'ai', placeholder: 'e.g. Kathmandu Cultural Tour' }),
          f('slug', 'URL slug', 'text', {
            required: true,
            placeholder: 'e.g. kathmandu-cultural-tour',
            hint: 'Used in the page address (/tours/slug) for every language. Lowercase letters, numbers and hyphens.',
          }),
          f('type', 'Tour type', 'select', { required: true, options: TOUR_TYPE_OPTIONS }),
          f('subtitle', 'Subtitle', 'text', { translate: 'ai', placeholder: 'A short line shown under the title' }),
        ],
      },
      {
        fields: [
          f('description', 'Short description', 'textarea', {
            translate: 'ai',
            rows: 2,
            maxLength: 600,
            placeholder: 'One or two sentences shown on tour cards and in search results',
          }),
          f('longDescription', 'Full description', 'textarea', {
            translate: 'ai',
            rows: 8,
            placeholder: 'Describe the experience: what travellers see, do and feel',
          }),
          f('heroImage', 'Hero image', 'image', { folder: 'tours', folderBy: 'slug', placeholder: 'Upload the tour hero image' }),
        ],
      },
    ],
  },
  { id: 'gallery', label: 'Gallery', icon: Camera, title: 'Photo gallery', description: 'Photographs on the tour page. The large photo at the top is set under Basics.', kind: 'gallery', neutral: true, sections: [] },
  {
    id: 'location',
    label: 'Location',
    icon: MapPin,
    title: 'Location & travel styles',
    description: 'Link the tour to a country, region and trek so it shows up on those pages. All optional.',
    sections: [
      {
        columns: 3,
        fields: [
          f('countryId', 'Country', 'ref', { refKey: 'country', placeholder: 'Choose a country' }),
          f('regionId', 'Region', 'ref', {
            refKey: 'region',
            dependsOn: 'countryId',
            blockedPlaceholder: 'Choose a country first',
            placeholder: 'Choose a region',
            emptyPlaceholder: 'No regions in this country',
          }),
          f('trekId', 'Related trek', 'ref', {
            refKey: 'trek',
            dependsOn: 'regionId',
            blockedPlaceholder: 'Choose a region first',
            placeholder: 'Choose a trek',
            emptyPlaceholder: 'No treks in this region',
          }),
        ],
      },
      {
        fields: [
          f('destination', 'Destination label', 'text', {
            placeholder: 'e.g. Nepal, or Kathmandu & Pokhara',
            hint: 'Shown in search results and structured data. Defaults to the country name.',
          }),
          f('travelStyles', 'Travel styles', 'multiselect', {
            refKey: 'travelStyle',
            hint: 'The tour appears on the page of every style you select.',
            emptyText: 'No travel styles yet. Create them under Styles.',
          }),
        ],
      },
    ],
  },
  {
    id: 'pricing',
    label: 'Price & duration',
    icon: DollarSign,
    title: 'Price, duration & group',
    description: 'Price, how long it takes, how hard it is and who it suits.',
    sections: [
      {
        title: 'Price',
        columns: 4,
        fields: [
          f('price.amount', 'Price from', 'number', { min: 0, step: 1 }),
          f('price.currency', 'Currency', 'select', { options: CURRENCY_OPTIONS }),
          f('price.pricePer', 'Price is', 'select', { options: PRICE_PER_OPTIONS }),
          f('price.discount', 'Discount (%)', 'number', { min: 0, max: 100, step: 1 }),
        ],
      },
      {
        title: 'Duration & difficulty',
        columns: 3,
        fields: [
          f('duration.days', 'Days', 'number', { min: 0, max: 365, step: 1 }),
          f('duration.nights', 'Nights', 'number', { min: 0, max: 365, step: 1 }),
          f('difficulty', 'Difficulty', 'select', { options: DIFFICULTY_OPTIONS }),
        ],
      },
      {
        fields: [
          f('physicalRequirement', 'Fitness required', 'textarea', {
            translate: 'ai',
            rows: 2,
            placeholder: 'e.g. Comfortable walking 4 to 6 hours a day',
          }),
        ],
      },
      {
        title: 'Group & guests',
        columns: 4,
        fields: [
          f('groupSize.min', 'Group size from', 'number', { min: 0, max: 500, step: 1 }),
          f('groupSize.max', 'Group size up to', 'number', { min: 0, max: 500, step: 1 }),
          f('ageRequirement.min', 'Minimum age', 'number', { min: 0, max: 120, step: 1 }),
          f('ageRequirement.max', 'Maximum age', 'number', { min: 0, max: 120, step: 1 }),
        ],
      },
      {
        fields: [
          f('bestTime', 'Best time to go', 'list', { translate: 'ai', addLabel: 'Add period', placeholder: 'e.g. March to May' }),
        ],
      },
    ],
  },
  {
    id: 'itinerary',
    label: 'Itinerary',
    icon: CalendarDays,
    title: 'Highlights & itinerary',
    description: 'Day-by-day plan. Days are numbered automatically in the order shown.',
    sections: [
      {
        fields: [
          f('highlights', 'Highlights', 'list', { translate: 'ai', addLabel: 'Add highlight', placeholder: 'e.g. Sunrise over Everest' }),
          f('itinerary', 'Itinerary', 'rows', {
            translate: 'ai',
            itemLabel: 'Day',
            addLabel: 'Add day',
            stringKey: 'title',
            fields: [
              { key: 'title', label: 'Day title', type: 'text', translate: 'ai', placeholder: 'e.g. Fly to Lukla and trek to Phakding', span: 2 },
              { key: 'description', label: 'What happens', type: 'textarea', translate: 'ai', span: 2 },
              { key: 'activities', label: 'Activities', type: 'list', translate: 'ai', addLabel: 'Add activity', span: 2 },
              { key: 'accommodation', label: 'Overnight stay', type: 'text', translate: 'ai', span: 2, placeholder: 'e.g. Teahouse in Phakding' },
            ],
          }),
        ],
      },
    ],
  },
  {
    id: 'inclusions',
    label: 'Included',
    icon: ListChecks,
    title: 'What is included',
    description: 'What the price covers, what it does not, and what guests should bring.',
    sections: [
      {
        fields: [
          f('included', 'Included in the price', 'list', { translate: 'ai', addLabel: 'Add item', placeholder: 'e.g. Airport transfers' }),
          f('excluded', 'Not included', 'list', { translate: 'ai', addLabel: 'Add item', placeholder: 'e.g. International flights' }),
          f('equipment', 'What to bring', 'list', { translate: 'ai', addLabel: 'Add item', placeholder: 'e.g. Sturdy walking boots' }),
        ],
      },
    ],
  },
  {
    id: 'services',
    label: 'Stay & services',
    icon: BedDouble,
    title: 'Stay, transport, guide & meals',
    description: 'Describe where guests sleep, how they travel and what is provided along the way.',
    sections: [
      {
        title: 'Accommodation',
        columns: 2,
        fields: [
          f('accommodation.type', 'Type', 'text', { placeholder: 'e.g. Teahouse, 4-star hotel' }),
          f('accommodation.name', 'Name', 'text', { translate: 'ai' }),
          f('accommodation.rating', 'Star rating', 'number', { min: 0, max: 5, step: 1 }),
          f('accommodation.amenities', 'Amenities', 'list', { translate: 'ai', addLabel: 'Add amenity', span: 2 }),
          f('accommodation.description', 'Description', 'textarea', { translate: 'ai', rows: 3, span: 2 }),
        ],
      },
      {
        title: 'Transport',
        columns: 2,
        fields: [
          f('transportation.included', 'Transport is included', 'checkbox'),
          f('transportation.type', 'Type', 'text', { translate: 'ai', placeholder: 'e.g. Private car, domestic flight' }),
          f('transportation.details', 'Details', 'textarea', { translate: 'ai', rows: 3, span: 2 }),
        ],
      },
      {
        title: 'Guide',
        columns: 2,
        fields: [
          f('guide.included', 'A guide is included', 'checkbox'),
          f('guide.type', 'Type', 'text', { translate: 'ai', placeholder: 'e.g. Licensed English-speaking guide' }),
          f('guide.language', 'Languages spoken', 'list', { addLabel: 'Add language', span: 2, placeholder: 'e.g. English' }),
        ],
      },
      {
        title: 'Meals',
        columns: 2,
        fields: [
          f('meals.included', 'Meals are included', 'checkbox'),
          f('meals.type', 'Type', 'text', { translate: 'ai', placeholder: 'e.g. Breakfast and dinner' }),
          f('meals.dietaryOptions', 'Dietary options', 'list', { addLabel: 'Add option', span: 2, placeholder: 'e.g. Vegetarian' }),
        ],
      },
    ],
  },
  {
    id: 'booking',
    label: 'Booking',
    icon: ScrollText,
    title: 'Booking & policies',
    description: 'How far ahead guests should book and the rules that apply.',
    sections: [
      {
        columns: 2,
        fields: [f('booking.advanceBooking', 'Book at least (days ahead)', 'number', { min: 0, step: 1 })],
      },
      {
        fields: [
          f('booking.cancellationPolicy', 'Cancellation policy', 'textarea', { translate: 'ai', rows: 4 }),
          f('booking.refundPolicy', 'Refund policy', 'textarea', { translate: 'ai', rows: 4 }),
          f('booking.terms', 'Terms & conditions', 'textarea', { translate: 'ai', rows: 5 }),
        ],
      },
    ],
  },
  {
    id: 'seo',
    label: 'SEO',
    icon: Search,
    title: 'Search & sharing',
    description: 'How the tour appears in search results and when shared on social media.',
    sections: [
      {
        fields: [
          f('seo.metaTitle', 'SEO title', 'text', { translate: 'ai', maxLength: 120, counter: 60, hint: 'Aim for 60 characters or fewer.' }),
          f('seo.metaDescription', 'SEO description', 'textarea', {
            translate: 'ai',
            rows: 3,
            maxLength: 320,
            counter: 160,
            hint: 'Aim for about 150 to 160 characters.',
          }),
          f('seo.keywords', 'Keywords', 'list', { translate: 'ai', addLabel: 'Add keyword', bulk: true }),
          f('seo.canonicalUrl', 'Canonical URL', 'text', { placeholder: 'https://…' }),
          f('seo.ogImage', 'Social share image', 'image', { folder: 'tours', folderBy: 'slug', folderSuffix: 'seo', placeholder: 'Upload an image for social sharing' }),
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
          f('settings.order', 'Order', 'number', { min: 0, step: 1, hint: 'Lower numbers are shown first.' }),
          f('visible', 'Visible on the website', 'checkbox'),
          f('featured', 'Featured', 'checkbox'),
          f('settings.showInMenu', 'Show in the site menu', 'checkbox'),
        ],
      },
    ],
  },
];

/* ---------------------------- defaults & conversion ---------------------------- */

const DEFAULTS = {
  type: 'tour',
  difficulty: 'N/A',
  status: 'PUBLISHED',
  visible: true,
  'price.currency': 'USD',
  'price.pricePer': 'person',
  'price.amount': 0,
  'price.discount': 0,
  'duration.days': 0,
  'duration.nights': 0,
  'groupSize.min': 1,
  'groupSize.max': 12,
  'ageRequirement.min': 0,
  'ageRequirement.max': 100,
  'accommodation.rating': 0,
  'booking.advanceBooking': 30,
  'settings.order': 0,
};

const urlOf = (v) => (v && typeof v === 'object' ? v.url || '' : v || '');

const engine = createSchemaEngine({
  tabs: TOUR_TABS,
  extras: () => ({ gallery: [], mediaDisplay: {}, savedMediaDisplay: {}, liveSlug: '' }),
  defaultFor: (field) => (field.path in DEFAULTS ? DEFAULTS[field.path] : undefined),
  fromApi: (merged, tour) => ({
    ...merged,
    mediaDisplay: storedTrekMedia(tour),
    savedMediaDisplay: storedTrekMedia(tour),
    // The address that works right now, for the "View" button
    liveSlug: tour.status === 'PUBLISHED' && tour.visible !== false ? tour.slug : '',
    heroImage: urlOf(tour.heroImage),
    seo: { ...merged.seo, ogImage: urlOf(tour.seo?.ogImage) },
    gallery: (Array.isArray(tour.gallery) ? tour.gallery : []).map(urlOf).filter(Boolean),
    countryId: tour.countryId || '',
    regionId: tour.regionId || '',
    trekId: tour.trekId || '',
    // The API lists legacy "draft"/"active" labels in settings; the enum column is the source of truth.
    status: tour.status || 'PUBLISHED',
    visible: tour.visible !== false,
    featured: Boolean(tour.featured),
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

export const { tabFields, allFields, buildInitialData, buildFormData, toPayload, tabOfPath } = engine;
export const TOUR_ENGINE = engine;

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
const num = (v) => (v === '' || v === null || v === undefined ? null : Number(v));
const bad = (n, lo, hi, whole = false) => n !== null && (!Number.isFinite(n) || n < lo || n > hi || (whole && !Number.isInteger(n)));

/** Mirrors the API rules so most mistakes are caught before the request. Returns `{ path: message }`. */
export function validateTour(data) {
  const errors = {};
  if (!String(data.title || '').trim()) errors.title = 'Enter the tour title';
  if (!String(data.slug || '').trim()) errors.slug = 'Enter a URL slug';
  else if (!SLUG_RE.test(data.slug)) errors.slug = 'Use lowercase letters, numbers and single hyphens only';
  if (!data.type) errors.type = 'Choose a tour type';

  if (bad(num(getAt(data, 'price.amount')), 0, 1e9)) errors['price.amount'] = 'Price must be zero or more';
  if (bad(num(getAt(data, 'price.discount')), 0, 100)) errors['price.discount'] = 'Discount must be between 0 and 100';
  for (const key of ['days', 'nights']) {
    if (bad(num(getAt(data, `duration.${key}`)), 0, 365, true)) errors[`duration.${key}`] = 'Enter a whole number between 0 and 365';
  }
  for (const [key, label, top] of [
    ['groupSize', 'Group size', 500],
    ['ageRequirement', 'Age', 120],
  ]) {
    const min = num(getAt(data, `${key}.min`));
    const max = num(getAt(data, `${key}.max`));
    if (bad(min, 0, top)) errors[`${key}.min`] = `${label} must be between 0 and ${top}`;
    if (bad(max, 0, top)) errors[`${key}.max`] = `${label} must be between 0 and ${top}`;
    if (!errors[`${key}.max`] && min !== null && max !== null && min > max) {
      errors[`${key}.max`] = `${label} maximum must not be lower than the minimum`;
    }
  }
  if (bad(num(getAt(data, 'accommodation.rating')), 0, 5)) errors['accommodation.rating'] = 'Rating must be between 0 and 5';

  const canonical = getAt(data, 'seo.canonicalUrl');
  if (!isBlank(canonical) && !isUrl(canonical)) errors['seo.canonicalUrl'] = 'Enter a full link starting with http:// or https://';
  if (String(getAt(data, 'seo.metaTitle') || '').length > 120) errors['seo.metaTitle'] = 'SEO title must be 120 characters or fewer';
  if (String(getAt(data, 'seo.metaDescription') || '').length > 320) errors['seo.metaDescription'] = 'SEO description must be 320 characters or fewer';
  if ((data.itinerary || []).length > 60) errors.itinerary = 'A tour can have at most 60 itinerary days';
  return errors;
}
