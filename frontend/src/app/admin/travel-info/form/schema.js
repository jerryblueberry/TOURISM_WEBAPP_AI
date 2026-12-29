import { BookOpen, Camera, ListChecks, HelpCircle, Search, Settings } from 'lucide-react';
import { getAt, isBlank } from '@/components/admin/schemaForm/paths';
import createSchemaEngine from '@/components/admin/schemaForm/engine';
import { changedTrekMedia, storedTrekMedia } from '@/lib/trekMediaForm';
import { TRAVEL_INFO_CATEGORIES } from '@/lib/travelInfoCategories';

/**
 * Single source of truth for the Travel info form (same approach as Regions and Tours).
 * Paths match the public pages (`practicalInfo.importantNotes`, `seo.metaTitle` …) so French text
 * saved under `translations.fr.<path>` is picked up by `getTranslatedTravelInfo` without mapping.
 */

const f = (path, label, type, extra = {}) => ({ path, label, type, ...extra });

export const CATEGORY_OPTIONS = TRAVEL_INFO_CATEGORIES.map((c) => ({ value: c.value, label: c.label }));

export const STATUS_OPTIONS = [
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'ARCHIVED', label: 'Archived' },
];

export const TRAVEL_INFO_TABS = [
  {
    id: 'basic',
    label: 'Basics',
    icon: BookOpen,
    title: 'Basic information',
    description: 'Title, URL, category and the introduction readers see first. Title, URL and category are required.',
    badge: 'Required',
    sections: [
      {
        fields: [
          f('title', 'Guide title', 'text', { required: true, translate: 'ai', placeholder: 'e.g. Nepal Visa Guide' }),
        ],
      },
      {
        columns: 2,
        fields: [
          f('slug', 'URL slug', 'text', {
            required: true,
            placeholder: 'e.g. nepal-visa-guide',
            hint: 'Used in the page address (/travel-info/slug) for every language. Lowercase letters, numbers and hyphens.',
          }),
          f('category', 'Category', 'select', { required: true, options: CATEGORY_OPTIONS }),
        ],
      },
      {
        fields: [
          f('shortDescription', 'Summary', 'textarea', {
            translate: 'ai',
            rows: 2,
            maxLength: 400,
            placeholder: 'One or two sentences shown on cards and in the site menu',
          }),
          f('description', 'Introduction', 'textarea', {
            translate: 'ai',
            rows: 7,
            placeholder: 'Explain what this guide covers and who it is for. Line breaks are kept.',
          }),
          f('heroImage', 'Hero image', 'image', { folder: 'travel-info', folderBy: 'slug', placeholder: 'Upload a header image' }),
        ],
      },
    ],
  },
  { id: 'gallery', label: 'Gallery', icon: Camera, title: 'Photo gallery', description: 'Photographs on the guide page. The large photo at the top is set under Basics.', kind: 'gallery', neutral: true, sections: [] },
  {
    id: 'content',
    label: 'Content',
    icon: BookOpen,
    title: 'Guide content',
    description: 'The body of the guide, as titled sections. Add as many as you need, in the order readers should see them.',
    sections: [
      {
        fields: [
          f('sections', 'Sections', 'rows', {
            translate: 'ai',
            itemLabel: 'Section',
            addLabel: 'Add section',
            stringKey: 'title',
            fields: [
              { key: 'title', label: 'Section title', type: 'text', translate: 'ai', placeholder: 'e.g. Getting a visa on arrival', span: 2 },
              { key: 'content', label: 'Text', type: 'textarea', translate: 'ai', span: 2, placeholder: 'Explain this part. Line breaks are kept.' },
              { key: 'bullets', label: 'Key points', type: 'list', translate: 'ai', addLabel: 'Add point', span: 2 },
            ],
          }),
        ],
      },
    ],
  },
  {
    id: 'practical',
    label: 'Practical info',
    icon: ListChecks,
    title: 'Practical information',
    description: 'Quick facts travellers look for: notes, requirements, documents, costs and useful links.',
    sections: [
      {
        fields: [
          f('practicalInfo.importantNotes', 'Important notes', 'list', { translate: 'ai', addLabel: 'Add note', placeholder: 'e.g. Carry US dollars in cash' }),
          f('practicalInfo.requirements', 'Requirements', 'list', { translate: 'ai', addLabel: 'Add requirement', placeholder: 'e.g. Passport valid for 6 months' }),
          f('practicalInfo.documents', 'Documents to bring', 'list', { translate: 'ai', addLabel: 'Add document', placeholder: 'e.g. Two passport photos' }),
          f('practicalInfo.costs', 'Costs', 'rows', {
            translate: 'ai',
            itemLabel: 'Cost',
            addLabel: 'Add cost',
            stringKey: 'label',
            fields: [
              { key: 'label', label: 'What it covers', type: 'text', translate: 'ai', placeholder: 'e.g. 15-day tourist visa' },
              { key: 'amount', label: 'Amount', type: 'text', placeholder: 'e.g. USD 30' },
              { key: 'note', label: 'Note', type: 'text', translate: 'ai', span: 2, placeholder: 'Optional detail' },
            ],
          }),
          f('links', 'Useful links', 'rows', {
            translate: 'ai',
            itemLabel: 'Link',
            addLabel: 'Add link',
            stringKey: 'label',
            fields: [
              { key: 'label', label: 'Link text', type: 'text', translate: 'ai', placeholder: 'e.g. Official immigration website' },
              { key: 'url', label: 'Web address', type: 'text', placeholder: 'https://…' },
            ],
          }),
          f('countryIds', 'Applies to', 'multiselect', {
            refKey: 'country',
            hint: 'Leave empty if the guide applies to every destination.',
            emptyText: 'No countries yet. Create them under Countries.',
          }),
        ],
      },
    ],
  },
  {
    id: 'faqs',
    label: 'FAQs',
    icon: HelpCircle,
    title: 'Frequently asked questions',
    description: 'Short answers to the questions travellers ask most about this topic.',
    sections: [
      {
        fields: [
          f('faqs', 'Questions', 'rows', {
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
    description: 'How the guide appears in search results and when shared on social media.',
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
          f('seo.ogImage', 'Social share image', 'image', { folder: 'travel-info', folderBy: 'slug', folderSuffix: 'seo', placeholder: 'Upload an image for social sharing' }),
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
          f('menuOrder', 'Order', 'number', { min: 0, step: 1, hint: 'Lower numbers are shown first.' }),
          f('visible', 'Visible on the website', 'checkbox'),
          f('featured', 'Featured', 'checkbox'),
          f('showInMenu', 'Show in the site menu', 'checkbox'),
        ],
      },
    ],
  },
];

/* ---------------------------- defaults & conversion ---------------------------- */

const DEFAULTS = {
  category: 'general',
  status: 'PUBLISHED',
  visible: true,
  showInMenu: true,
  menuOrder: 0,
};

const urlOf = (v) => (v && typeof v === 'object' ? v.url || '' : v || '');

const engine = createSchemaEngine({
  tabs: TRAVEL_INFO_TABS,
  extras: () => ({ gallery: [], mediaDisplay: {}, savedMediaDisplay: {}, liveSlug: '' }),
  defaultFor: (field) => (field.path in DEFAULTS ? DEFAULTS[field.path] : undefined),
  fromApi: (merged, doc) => ({
    ...merged,
    mediaDisplay: storedTrekMedia(doc),
    savedMediaDisplay: storedTrekMedia(doc),
    // The address that works right now, for the "View" button
    liveSlug: doc.status === 'PUBLISHED' && doc.visible !== false ? doc.slug : '',
    heroImage: urlOf(doc.heroImage),
    seo: { ...merged.seo, ogImage: urlOf(doc.seo?.ogImage) },
    countryIds: Array.isArray(doc.countryIds) ? doc.countryIds : [],
    category: doc.category || 'general',
    menuOrder: doc.menuOrder ?? 0,
    status: doc.status || 'PUBLISHED',
    visible: doc.visible !== false,
    featured: Boolean(doc.featured),
    showInMenu: doc.showInMenu !== false,
  }),
  toApi: (payload, formData) => {
    const mediaDisplay = changedTrekMedia(formData, ['photos']);
    return mediaDisplay.photos ? { ...payload, mediaDisplay } : payload;
  },
});

export const { tabFields, allFields, buildInitialData, buildFormData, toPayload, tabOfPath } = engine;
export const TRAVEL_INFO_ENGINE = engine;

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

/** Mirrors the API rules so most mistakes are caught before the request. Returns `{ path: message }`. */
export function validateTravelInfo(data) {
  const errors = {};
  if (!String(data.title || '').trim()) errors.title = 'Enter the guide title';
  if (!String(data.slug || '').trim()) errors.slug = 'Enter a URL slug';
  else if (!SLUG_RE.test(data.slug)) errors.slug = 'Use lowercase letters, numbers and single hyphens only';
  if (!data.category) errors.category = 'Choose a category';
  if (String(data.shortDescription || '').length > 400) errors.shortDescription = 'Summary must be 400 characters or fewer';

  (data.links || []).forEach((row, i) => {
    if (!isBlank(row?.url) && !isUrl(row.url)) errors[`links.${i}.url`] = 'Enter a full link starting with http:// or https://';
  });

  const canonical = getAt(data, 'seo.canonicalUrl');
  if (!isBlank(canonical) && !isUrl(canonical)) errors['seo.canonicalUrl'] = 'Enter a full link starting with http:// or https://';
  if (String(getAt(data, 'seo.metaTitle') || '').length > 120) errors['seo.metaTitle'] = 'SEO title must be 120 characters or fewer';
  if (String(getAt(data, 'seo.metaDescription') || '').length > 320) errors['seo.metaDescription'] = 'SEO description must be 320 characters or fewer';
  if (Number(data.menuOrder) < 0) errors.menuOrder = 'Order must be zero or more';
  return errors;
}
