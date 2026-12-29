import { Mountain, Camera, Ruler, DollarSign, ListChecks, Search, Settings } from 'lucide-react';
import { getAt, isBlank, MONTHS } from '@/components/admin/schemaForm/paths';
import createSchemaEngine from '@/components/admin/schemaForm/engine';
import { changedTrekMedia, storedTrekMedia } from '@/lib/trekMediaForm';

/**
 * Single source of truth for the Trek "Core details" form (same approach as Tours and Regions).
 * One description drives the EN / FR renderer, API <-> form conversion, client validation,
 * error -> tab mapping and the AI translation plan. Paths match what the public trek page reads
 * (`shortDescription`, `content.highlights`, `pricing.priceIncludes`, `meta.seoTitle` …), so French
 * text saved under `translations.fr.<path>` is picked up by `getTranslatedTrek` unchanged.
 *
 * Sections that live on the "More details" form (equipment, health, permits …) are not listed here
 * and never repeated; the API keeps them untouched when this form saves.
 */

const f = (path, label, type, extra = {}) => ({ path, label, type, ...extra });

export const DIFFICULTY_OPTIONS = [
  { value: 'EASY', label: 'Easy' },
  { value: 'MODERATE', label: 'Moderate' },
  { value: 'CHALLENGING', label: 'Challenging' },
  { value: 'STRENUOUS', label: 'Strenuous' },
  { value: 'EXTREME', label: 'Extreme' },
];
export const DIFFICULTY_LABEL = Object.fromEntries(DIFFICULTY_OPTIONS.map((d) => [d.value, d.label]));

export const STATUS_OPTIONS = [
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'ARCHIVED', label: 'Archived' },
];

export const CURRENCY_OPTIONS = ['USD', 'EUR', 'GBP', 'NPR'];

export const TREK_TABS = [
  {
    id: 'basic',
    label: 'Basics',
    icon: Mountain,
    title: 'Basic information',
    description: 'Title, URL, location, summary and the main photo. Title and URL are required.',
    badge: 'Required',
    sections: [
      {
        columns: 2,
        fields: [
          f('title', 'Trek title', 'text', { required: true, translate: 'ai', placeholder: 'e.g. Everest Base Camp Trek' }),
          f('slug', 'URL slug', 'text', {
            required: true,
            placeholder: 'e.g. everest-base-camp-trek',
            hint: 'Used in the page address for every language. Lowercase letters, numbers and hyphens.',
          }),
          f('countryId', 'Country', 'ref', { refKey: 'country', placeholder: 'Choose a country' }),
          f('regionId', 'Region', 'ref', {
            refKey: 'region',
            dependsOn: 'countryId',
            blockedPlaceholder: 'Choose a country first',
            placeholder: 'Choose a region',
            emptyPlaceholder: 'No regions in this country',
            hint: 'A trek needs a country and region to appear on its public page.',
          }),
          f('difficulty', 'Difficulty', 'select', { options: DIFFICULTY_OPTIONS }),
          f('subtitle', 'Subtitle', 'text', { translate: 'ai', placeholder: 'e.g. 14 days · up to 5,545 m' }),
        ],
      },
      {
        fields: [
          f('shortDescription', 'Short description', 'textarea', {
            translate: 'ai',
            rows: 2,
            maxLength: 600,
            placeholder: 'One or two sentences shown on trek cards and in search results',
          }),
          f('overview', 'Full description', 'textarea', {
            translate: 'ai',
            rows: 8,
            placeholder: 'Describe the trek: the route, what travellers see, do and feel',
          }),
          f('featuredImage', 'Main photo', 'image', { folder: 'treks', folderBy: 'slug', placeholder: 'Upload the trek main photo' }),
        ],
      },
      {
        title: 'Travel styles',
        fields: [
          f('travelStyles', 'Travel styles', 'multiselect', {
            refKey: 'travelStyle',
            hint: 'The trek appears on the page of every style you select.',
            emptyText: 'No travel styles yet. Create them under Styles.',
          }),
        ],
      },
    ],
  },
  { id: 'gallery', label: 'Gallery', icon: Camera, title: 'Photo gallery', description: 'Photographs on the trek page. The large photo at the top is set under Basics.', kind: 'gallery', neutral: true, sections: [] },
  {
    id: 'facts',
    label: 'Trek facts',
    icon: Ruler,
    title: 'Duration, altitude & group',
    description: 'The quick facts shown at the top of the trek page.',
    sections: [
      {
        columns: 3,
        fields: [
          f('durationDays', 'Duration (days)', 'number', { min: 1, max: 365, step: 1 }),
          f('maxAltitudeM', 'Maximum altitude (m)', 'number', { min: 0, max: 9000, step: 1 }),
          f('altitudeGainM', 'Altitude gain per day (m)', 'number', { min: 0, max: 15000, step: 1 }),
          f('groupSizeMin', 'Group size from', 'number', { min: 1, max: 500, step: 1 }),
          f('groupSizeMax', 'Group size up to', 'number', { min: 1, max: 500, step: 1 }),
        ],
      },
      {
        fields: [f('bestMonths', 'Best months to go', 'months')],
      },
      {
        title: 'Route',
        columns: 2,
        fields: [
          f('startPoint', 'Starting point', 'text', { translate: 'ai', placeholder: 'e.g. Lukla' }),
          f('endPoint', 'Ending point', 'text', { translate: 'ai', placeholder: 'e.g. Lukla' }),
          f('trailCondition', 'Trail conditions', 'textarea', { translate: 'ai', rows: 3, span: 2 }),
        ],
      },
    ],
  },
  {
    id: 'pricing',
    label: 'Pricing',
    icon: DollarSign,
    title: 'Pricing & inclusions',
    description: 'What the trek costs and what the price covers.',
    sections: [
      {
        columns: 3,
        fields: [
          f('priceFrom', 'Price from (per person)', 'number', { min: 0, step: 1 }),
          f('pricePrivate', 'Private group price', 'number', { min: 0, step: 1 }),
          f('currency', 'Currency', 'select', { options: CURRENCY_OPTIONS }),
        ],
      },
      {
        fields: [
          f('pricing.priceIncludes', 'Included in the price', 'list', { translate: 'ai', addLabel: 'Add item', placeholder: 'e.g. Licensed guide and porters' }),
          f('pricing.priceExcludes', 'Not included', 'list', { translate: 'ai', addLabel: 'Add item', placeholder: 'e.g. International flights' }),
          f('pricing.priceNotes', 'Pricing notes', 'textarea', { translate: 'ai', rows: 3 }),
          f('pricing.cancellationPolicy', 'Cancellation policy', 'textarea', { translate: 'ai', rows: 3 }),
        ],
      },
    ],
  },
  {
    id: 'content',
    label: 'Highlights & FAQ',
    icon: ListChecks,
    title: 'Highlights & questions',
    description: 'What makes the trek special and the questions travellers ask most. The day-by-day plan is on the Itinerary tab.',
    sections: [
      {
        fields: [
          f('content.highlights', 'Highlights', 'list', { translate: 'ai', addLabel: 'Add highlight', placeholder: 'e.g. Sunrise from Kala Patthar' }),
          f('content.challenges', 'Challenges', 'list', { translate: 'ai', addLabel: 'Add challenge' }),
          f('content.rewards', 'Rewards', 'list', { translate: 'ai', addLabel: 'Add reward' }),
          f('content.faq', 'Frequently asked questions', 'rows', {
            translate: 'ai',
            itemLabel: 'Question',
            addLabel: 'Add question',
            stringKey: 'question',
            fields: [
              { key: 'question', label: 'Question', type: 'text', translate: 'ai', span: 2 },
              { key: 'answer', label: 'Answer', type: 'textarea', translate: 'ai', span: 2 },
            ],
          }),
        ],
      },
    ],
  },
  {
    id: 'seo',
    label: 'SEO',
    icon: Search,
    title: 'Search & sharing',
    description: 'How the trek appears in search results and when shared on social media.',
    sections: [
      {
        fields: [
          f('meta.seoTitle', 'SEO title', 'text', { translate: 'ai', maxLength: 120, counter: 60, hint: 'Aim for 60 characters or fewer.' }),
          f('meta.seoDescription', 'SEO description', 'textarea', {
            translate: 'ai',
            rows: 3,
            maxLength: 320,
            counter: 160,
            hint: 'Aim for about 150 to 160 characters.',
          }),
          f('meta.keywords', 'Keywords', 'list', { translate: 'ai', addLabel: 'Add keyword', bulk: true }),
          f('meta.canonicalUrl', 'Canonical URL', 'text', { placeholder: 'https://…' }),
          f('meta.ogImage', 'Social share image', 'image', { folder: 'treks', folderBy: 'slug', folderSuffix: 'seo', placeholder: 'Upload an image for social sharing' }),
        ],
      },
    ],
  },
  {
    id: 'status',
    label: 'Status',
    icon: Settings,
    title: 'Status & visibility',
    description: 'Publishing state and whether the trek is shown on the website.',
    neutral: true,
    sections: [
      {
        columns: 3,
        fields: [
          f('status', 'Status', 'select', { options: STATUS_OPTIONS }),
          f('visible', 'Visible on the website', 'checkbox'),
          f('featured', 'Featured', 'checkbox'),
        ],
      },
    ],
  },
];

/* ---------------------------- defaults & conversion ---------------------------- */

const DEFAULTS = {
  difficulty: 'MODERATE',
  currency: 'USD',
  status: 'PUBLISHED',
  visible: true,
  groupSizeMin: 2,
  groupSizeMax: 12,
};

const urlOf = (v) => (v && typeof v === 'object' ? v.url || '' : v || '');
const monthNumber = (name) => MONTHS.indexOf(name) + 1;

const engine = createSchemaEngine({
  tabs: TREK_TABS,
  extras: () => ({ gallery: [], mediaDisplay: {}, savedMediaDisplay: {}, itineraryImages: [], isNewTrek: true }),
  defaultFor: (field) => (field.path in DEFAULTS ? DEFAULTS[field.path] : undefined),
  fromApi: (merged, trek) => {
    const fr = { ...(merged.translations?.fr || {}) };
    // The public page reads the long text as `description` in French; show it on the same field
    if (!fr.overview && fr.description) fr.overview = fr.description;
    return {
      ...merged,
      mediaDisplay: storedTrekMedia(trek),
      savedMediaDisplay: storedTrekMedia(trek),
      itineraryImages: Array.isArray(trek.itineraryImages) ? trek.itineraryImages.filter((i) => i && (typeof i === 'string' || i.url)).map((i) => (typeof i === 'string' ? { url: i } : i)) : [],
      isNewTrek: false,
      featuredImage: urlOf(trek.featuredImage),
      meta: { ...merged.meta, ogImage: urlOf(trek.meta?.ogImage) },
      gallery: (Array.isArray(trek.gallery) ? trek.gallery : []).map(urlOf).filter(Boolean),
      countryId: trek.countryId || '',
      regionId: trek.regionId || '',
      difficulty: trek.difficulty || DEFAULTS.difficulty,
      status: trek.status || 'PUBLISHED',
      visible: trek.visible !== false,
      featured: Boolean(trek.featured),
      shortDescription: trek.shortDescription ?? trek.summary ?? '',
      overview: trek.overview ?? trek.description ?? '',
      translations: { ...(merged.translations || {}), fr },
      itineraryDayCount: trek._count?.itineraryDays ?? (Array.isArray(trek.itineraryDays) ? trek.itineraryDays.length : undefined),
    };
  },
  toApi: (payload, formData) => {
    const fr = { ...(payload.translations?.fr || {}) };
    if (fr.overview !== undefined) fr.description = fr.overview;
    const mediaDisplay = changedTrekMedia(formData);
    return {
      ...payload,
      ...(Object.keys(mediaDisplay).length ? { mediaDisplay } : {}),
      ...(formData.isNewTrek && formData.itineraryImages?.length ? { itineraryImages: formData.itineraryImages } : {}),
      // The column stores month numbers; the form works with month names
      bestMonths: (payload.bestMonths || []).map(monthNumber).filter((n) => n > 0),
      gallery: Array.isArray(formData.gallery) ? formData.gallery : [],
      translations: { ...payload.translations, fr },
    };
  },
});

export const { tabFields, allFields, buildInitialData, buildFormData, toPayload, tabOfPath } = engine;
export const TREK_ENGINE = engine;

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
export function validateTrek(data) {
  const errors = {};
  if (!String(data.title || '').trim()) errors.title = 'Enter the trek title';
  if (!String(data.slug || '').trim()) errors.slug = 'Enter a URL slug';
  else if (!SLUG_RE.test(data.slug)) errors.slug = 'Use lowercase letters, numbers and single hyphens only';

  if (bad(num(data.durationDays), 1, 365, true)) errors.durationDays = 'Enter a whole number of days from 1 to 365';
  if (bad(num(data.maxAltitudeM), 0, 9000, true)) errors.maxAltitudeM = 'Altitude must be a whole number between 0 and 9000 m';
  if (bad(num(data.altitudeGainM), 0, 15000, true)) errors.altitudeGainM = 'Enter a whole number of metres';
  if (bad(num(data.priceFrom), 0, 1e9)) errors.priceFrom = 'Price must be zero or more';
  if (bad(num(data.pricePrivate), 0, 1e9)) errors.pricePrivate = 'Price must be zero or more';

  const min = num(data.groupSizeMin);
  const max = num(data.groupSizeMax);
  if (bad(min, 1, 500, true)) errors.groupSizeMin = 'Enter a whole number from 1 to 500';
  if (bad(max, 1, 500, true)) errors.groupSizeMax = 'Enter a whole number from 1 to 500';
  if (!errors.groupSizeMax && min !== null && max !== null && min > max) errors.groupSizeMax = 'Group maximum must not be lower than the minimum';

  const canonical = getAt(data, 'meta.canonicalUrl');
  if (!isBlank(canonical) && !isUrl(canonical)) errors['meta.canonicalUrl'] = 'Enter a full link starting with http:// or https://';
  if (String(getAt(data, 'meta.seoTitle') || '').length > 120) errors['meta.seoTitle'] = 'SEO title must be 120 characters or fewer';
  if (String(getAt(data, 'meta.seoDescription') || '').length > 320) errors['meta.seoDescription'] = 'SEO description must be 320 characters or fewer';
  if ((getAt(data, 'content.faq') || []).length > 60) errors['content.faq'] = 'A trek can have at most 60 questions';
  return errors;
}
