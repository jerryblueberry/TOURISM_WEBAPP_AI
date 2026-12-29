import { BookOpen, Camera, Image as ImageIcon, Sparkles, HelpCircle, Search, Settings } from 'lucide-react';
import { getAt, isBlank } from '@/components/admin/schemaForm/paths';
import createSchemaEngine from '@/components/admin/schemaForm/engine';
import { changedTrekMedia, storedTrekMedia } from '@/lib/trekMediaForm';
import { STYLE_CATEGORIES, STYLE_ICONS } from '@/lib/travelStyleCategories';

/**
 * Single source of truth for the Travel style form (same approach as Travel info, Regions and Tours).
 * Paths match what the public pages read (`hero.title`, `whyChoose.reasons`, `seo.metaTitle` …), so French
 * text saved under `translations.fr.<path>` is picked up by `getTranslatedTravelStyle` without mapping.
 */

const f = (path, label, type, extra = {}) => ({ path, label, type, ...extra });

export const CATEGORY_OPTIONS = STYLE_CATEGORIES.map((c) => ({ value: c.value, label: c.label }));
export const ICON_OPTIONS = STYLE_ICONS.map((name) => ({ value: name, label: name }));

export const STATUS_OPTIONS = [
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'ARCHIVED', label: 'Archived' },
];

export const TRAVEL_STYLE_TABS = [
  {
    id: 'basic',
    label: 'Basics',
    icon: BookOpen,
    title: 'Basic information',
    description: 'Name, URL, category and the descriptions shown on cards and at the top of the style page. Name, URL and category are required.',
    badge: 'Required',
    sections: [
      {
        fields: [f('name', 'Style name', 'text', { required: true, translate: 'ai', placeholder: 'e.g. Peak Climbing' })],
      },
      {
        columns: 2,
        fields: [
          f('slug', 'URL slug', 'text', {
            required: true,
            placeholder: 'e.g. peak-climbing',
            hint: 'Used in the page address (/styles/slug). Treks and tours are linked to a style by this slug; changing it later keeps them linked and redirects the old address.',
          }),
          f('category', 'Category', 'select', { required: true, options: CATEGORY_OPTIONS, hint: 'Groups the style in the site menu and on the Travel styles page.' }),
        ],
      },
      {
        fields: [
          f('tagline', 'Tagline', 'text', { translate: 'ai', maxLength: 200, placeholder: 'e.g. Summit a Himalayan peak with expert guides' }),
          f('description', 'Short description', 'textarea', {
            translate: 'ai',
            rows: 2,
            maxLength: 400,
            placeholder: 'One or two sentences shown on cards and in the site menu',
          }),
          f('longDescription', 'About this style', 'textarea', {
            translate: 'ai',
            rows: 8,
            placeholder: 'The full introduction on the style page. Line breaks are kept.',
          }),
        ],
      },
    ],
  },
  {
    id: 'header',
    label: 'Page header',
    icon: ImageIcon,
    title: 'Page header',
    description: 'The large banner at the top of the style page. Leave empty to use the style name and a plain background.',
    sections: [
      {
        fields: [
          f('hero.title', 'Header title', 'text', { translate: 'ai', maxLength: 150, placeholder: 'Defaults to the style name' }),
          f('hero.subtitle', 'Header subtitle', 'textarea', { translate: 'ai', rows: 2, maxLength: 300, placeholder: 'A short line under the title' }),
          f('hero.image', 'Header image', 'image', { folder: 'styles', folderBy: 'slug', placeholder: 'Upload a wide banner image' }),
        ],
      },
    ],
  },
  {
    id: 'highlights',
    label: 'Highlights',
    icon: Sparkles,
    title: 'Highlights & reasons',
    description: 'Short badges and the "why choose this style" cards that sell the experience.',
    sections: [
      {
        fields: [
          f('features', 'Highlights', 'list', {
            translate: 'ai',
            addLabel: 'Add highlight',
            placeholder: 'e.g. Licensed climbing guides',
            hint: 'Up to 12 short badges shown near the top of the page.',
          }),
        ],
      },
      {
        title: 'Why choose this style',
        fields: [
          f('whyChoose.title', 'Section title', 'text', { translate: 'ai', placeholder: 'e.g. Why choose Peak Climbing?' }),
          f('whyChoose.reasons', 'Reasons', 'rows', {
            translate: 'ai',
            itemLabel: 'Reason',
            addLabel: 'Add reason',
            stringKey: 'title',
            fields: [
              { key: 'title', label: 'Reason', type: 'text', translate: 'ai', span: 2 },
              { key: 'description', label: 'Description', type: 'textarea', translate: 'ai', span: 2 },
            ],
          }),
        ],
      },
    ],
  },
  { id: 'gallery', label: 'Gallery', icon: Camera, title: 'Photo gallery', description: 'Photographs on the style page. The large photo at the top is set under Page header.', kind: 'gallery', neutral: true, sections: [] },
  {
    id: 'faqs',
    label: 'FAQs',
    icon: HelpCircle,
    title: 'Frequently asked questions',
    description: 'Short answers to the questions travellers ask most about this style.',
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
    description: 'How the style appears in search results and when shared on social media.',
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
          f('seo.ogImage', 'Social share image', 'image', { folder: 'styles', folderBy: 'slug', folderSuffix: 'seo', placeholder: 'Upload an image for social sharing' }),
        ],
      },
    ],
  },
  {
    id: 'status',
    label: 'Menu & status',
    icon: Settings,
    title: 'Menu, status & visibility',
    description: 'Where the style appears in the site menu, its publishing state and ordering.',
    neutral: true,
    sections: [
      {
        columns: 3,
        fields: [
          f('status', 'Status', 'select', { options: STATUS_OPTIONS }),
          f('icon', 'Menu icon', 'select', { options: ICON_OPTIONS, hint: 'Shown beside the style in the site menu.' }),
          f('menuOrder', 'Order', 'number', { min: 0, step: 1, hint: 'Lower numbers are shown first within the category.' }),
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
  category: 'Adventure',
  icon: 'Star',
  status: 'PUBLISHED',
  visible: true,
  showInMenu: true,
  featured: false,
  menuOrder: 0,
};

const urlOf = (v) => (v && typeof v === 'object' ? v.url || '' : v || '');

const engine = createSchemaEngine({
  tabs: TRAVEL_STYLE_TABS,
  extras: () => ({ gallery: [], mediaDisplay: {}, savedMediaDisplay: {}, liveSlug: '' }),
  defaultFor: (field) => (field.path in DEFAULTS ? DEFAULTS[field.path] : undefined),
  fromApi: (merged, doc) => ({
    ...merged,
    mediaDisplay: storedTrekMedia(doc),
    savedMediaDisplay: storedTrekMedia(doc),
    // The address that works right now, for the "View" button
    liveSlug: doc.status === 'PUBLISHED' && doc.visible !== false ? doc.slug : '',
    hero: { ...merged.hero, image: urlOf(doc.hero?.image) },
    seo: { ...merged.seo, ogImage: urlOf(doc.seo?.ogImage) },
    features: Array.isArray(doc.features) ? doc.features.map((x) => (x && typeof x === 'object' ? x.title || '' : x)) : [],
    category: doc.category || 'Other',
    icon: doc.icon || 'Star',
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
export const TRAVEL_STYLE_ENGINE = engine;

/* --------------------------------- validation --------------------------------- */

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Mirrors the API rules so most mistakes are caught before the request. Returns `{ path: message }`. */
export function validateTravelStyle(data) {
  const errors = {};
  if (!String(data.name || '').trim()) errors.name = 'Enter the style name';
  if (!String(data.slug || '').trim()) errors.slug = 'Enter a URL slug';
  else if (!SLUG_RE.test(data.slug)) errors.slug = 'Use lowercase letters, numbers and single hyphens only';
  if (!data.category) errors.category = 'Choose a category';
  if (String(data.tagline || '').length > 200) errors.tagline = 'Tagline must be 200 characters or fewer';
  if (String(data.description || '').length > 400) errors.description = 'Short description must be 400 characters or fewer';
  if ((data.features || []).filter((x) => !isBlank(x)).length > 12) errors.features = 'A style can have at most 12 highlights';
  if ((getAt(data, 'whyChoose.reasons') || []).length > 12) errors['whyChoose.reasons'] = 'A style can have at most 12 reasons';
  if (String(getAt(data, 'seo.metaTitle') || '').length > 120) errors['seo.metaTitle'] = 'SEO title must be 120 characters or fewer';
  if (String(getAt(data, 'seo.metaDescription') || '').length > 320) errors['seo.metaDescription'] = 'SEO description must be 320 characters or fewer';
  if (Number(data.menuOrder) < 0) errors.menuOrder = 'Order must be zero or more';
  return errors;
}
