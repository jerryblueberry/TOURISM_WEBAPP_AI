import { Camera, FileText, ListOrdered, HelpCircle, Link2, Search, Settings } from 'lucide-react';
import { BLOG_CATEGORIES } from '@tourism/shared';
import { getAt, isBlank } from '@/components/admin/schemaForm/paths';
import createSchemaEngine from '@/components/admin/schemaForm/engine';
import { changedTrekMedia, storedTrekMedia } from '@/lib/trekMediaForm';
import SeoAssistant from './SeoAssistant';

/**
 * Single source of truth for the Blog post form (same approach as Travel info, Regions and Tours).
 * Paths match the public pages (`sections`, `faqs`, `seo.metaTitle` …) so French text saved under
 * `translations.fr.<path>` is picked up by `getTranslatedBlog` without any mapping.
 */

const f = (path, label, type, extra = {}) => ({ path, label, type, ...extra });

export const CATEGORY_OPTIONS = BLOG_CATEGORIES.map((c) => ({ value: c.value, label: c.label }));

export const STATUS_OPTIONS = [
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'ARCHIVED', label: 'Archived' },
];

export const BLOG_TABS = [
  {
    id: 'basic',
    label: 'Basics',
    icon: FileText,
    title: 'Basic information',
    description: 'Title, address, category and the summary readers see on cards. Title, URL and category are required.',
    badge: 'Required',
    sections: [
      {
        fields: [f('title', 'Post title', 'text', { required: true, translate: 'ai', placeholder: 'e.g. Everest Base Camp packing list' })],
      },
      {
        columns: 2,
        fields: [
          f('slug', 'URL slug', 'text', {
            required: true,
            placeholder: 'e.g. everest-base-camp-packing-list',
            hint: 'Page address (/blog/slug) in every language. Keep it short; lowercase letters, numbers and hyphens.',
          }),
          f('category', 'Category', 'select', { required: true, options: CATEGORY_OPTIONS }),
          f('authorName', 'Author', 'text', { placeholder: 'e.g. Pasang Sherpa', hint: 'Shown under the title. Leave empty to show the company name.' }),
          f('tags', 'Tags', 'list', { addLabel: 'Add tag', bulk: true, hint: 'Short topics such as "altitude" or "packing". Used for related posts and search keywords.' }),
        ],
      },
      {
        fields: [
          f('excerpt', 'Summary', 'textarea', {
            translate: 'ai',
            rows: 3,
            maxLength: 400,
            counter: 160,
            placeholder: 'One or two sentences that make someone want to read the post',
            hint: 'Shown on blog cards. Also the starting point for the search description.',
          }),
          f('featuredImage', 'Cover image', 'image', { folder: 'blog', folderBy: 'slug', placeholder: 'Upload a cover image' }),
          f('featuredImageAlt', 'Cover image description', 'text', {
            translate: 'ai',
            placeholder: 'Describe the photo, e.g. Trekkers crossing a suspension bridge near Namche',
            hint: 'Read by screen readers and search engines.',
          }),
        ],
      },
    ],
  },
  {
    id: 'content',
    label: 'Article',
    icon: ListOrdered,
    title: 'Article content',
    description: 'Write the post as sections. Each section has a heading (shown in the contents list), text, optional key points and an optional photo.',
    sections: [
      {
        fields: [
          f('sections', 'Sections', 'rows', {
            translate: 'ai',
            itemLabel: 'Section',
            addLabel: 'Add section',
            stringKey: 'heading',
            fields: [
              { key: 'heading', label: 'Heading', type: 'text', translate: 'ai', placeholder: 'e.g. Base layers that work', span: 2 },
              { key: 'body', label: 'Text', type: 'textarea', translate: 'ai', span: 2, placeholder: 'Write this section. A blank line starts a new paragraph.' },
              { key: 'bullets', label: 'Key points', type: 'list', translate: 'ai', addLabel: 'Add point', span: 2 },
              { key: 'image', label: 'Photo', type: 'image', folder: 'blog', placeholder: 'Upload a photo for this section', span: 2 },
              { key: 'imageAlt', label: 'Photo description', type: 'text', translate: 'ai', placeholder: 'Describe the photo for screen readers and search', span: 2 },
            ],
          }),
        ],
      },
    ],
  },
  { id: 'gallery', label: 'Gallery', icon: Camera, title: 'Photo gallery', description: 'Photographs shown together after the article. The cover is set under Basics, and section photos under Article.', kind: 'gallery', neutral: true, sections: [] },
  {
    id: 'faqs',
    label: 'FAQs',
    icon: HelpCircle,
    title: 'Frequently asked questions',
    description: 'Short answers to questions readers ask about this topic. Two or more can appear as rich results in Google.',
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
    id: 'related',
    label: 'Related',
    icon: Link2,
    title: 'Related treks and places',
    description: 'Link the post to the treks and places it talks about. They appear at the end of the article and help readers (and search engines) move through the site.',
    neutral: true,
    sections: [
      {
        fields: [
          f('relatedTrekIds', 'Treks', 'multiselect', { refKey: 'trek', emptyText: 'No treks yet. Create them under Treks.' }),
          f('relatedRegionIds', 'Regions', 'multiselect', { refKey: 'region', emptyText: 'No regions yet. Create them under Regions.' }),
          f('relatedCountryIds', 'Countries', 'multiselect', { refKey: 'country', emptyText: 'No countries yet. Create them under Countries.' }),
        ],
      },
    ],
  },
  {
    id: 'seo',
    label: 'SEO',
    icon: Search,
    title: 'Search & sharing',
    description: 'How the post appears in search results and when shared. Leave a field empty and a good value is created from the article automatically.',
    sections: [
      {
        fields: [
          f('seoAssistant', 'SEO assistant', 'custom', { component: SeoAssistant }),
          f('seo.metaTitle', 'SEO title', 'text', { translate: 'ai', maxLength: 120, counter: 60, hint: 'Empty = the post title. Aim for 60 characters or fewer.' }),
          f('seo.metaDescription', 'SEO description', 'textarea', {
            translate: 'ai',
            rows: 3,
            maxLength: 320,
            counter: 160,
            hint: 'Empty = made from the summary. Aim for 110 to 160 characters.',
          }),
          f('seo.keywords', 'Keywords', 'list', { translate: 'ai', addLabel: 'Add keyword', bulk: true, hint: 'Empty = tags and the most used terms in the article. The first keyword is treated as the main one.' }),
          f('seo.canonicalUrl', 'Canonical URL', 'text', { placeholder: 'https://…', hint: 'Only if the same article is published elsewhere first.' }),
          f('seo.ogImage', 'Social share image', 'image', { folder: 'blog', folderBy: 'slug', folderSuffix: 'seo', placeholder: 'Upload an image for social sharing', hint: 'Empty = the cover image.' }),
          f('seo.noindex', 'Hide this post from search engines', 'checkbox'),
        ],
      },
    ],
  },
  {
    id: 'status',
    label: 'Publishing',
    icon: Settings,
    title: 'Publishing & visibility',
    description: 'Publishing state, schedule and visibility on the website.',
    neutral: true,
    sections: [
      {
        columns: 2,
        fields: [
          f('status', 'Status', 'select', { options: STATUS_OPTIONS, hint: 'Scheduled posts go live automatically at the chosen time.' }),
          f('publishedAt', 'Publish date', 'datetime', { hint: 'Shown on the post. Empty = the moment it is first published.' }),
          f('visible', 'Visible on the website', 'checkbox'),
          f('featured', 'Featured on the blog page', 'checkbox'),
        ],
      },
    ],
  },
];

/* ---------------------------- defaults & conversion ---------------------------- */

const DEFAULTS = {
  category: 'travel-tips',
  status: 'DRAFT',
  visible: true,
  'seo.noindex': false,
};

const engine = createSchemaEngine({
  tabs: BLOG_TABS,
  extras: () => ({ gallery: [], mediaDisplay: {}, savedMediaDisplay: {}, liveSlug: '' }),
  defaultFor: (field) => (field.path in DEFAULTS ? DEFAULTS[field.path] : undefined),
  fromApi: (merged, doc) => ({
    ...merged,
    mediaDisplay: storedTrekMedia(doc),
    savedMediaDisplay: storedTrekMedia(doc),
    // The address that works right now, for the "View" button
    liveSlug: doc.status === 'PUBLISHED' && doc.visible !== false ? doc.slug : '',
    category: doc.category || 'travel-tips',
    status: doc.status || 'DRAFT',
    visible: doc.visible !== false,
    featured: Boolean(doc.featured),
    publishedAt: doc.publishedAt || '',
    seo: { ...merged.seo, noindex: Boolean(doc.seo?.noindex) },
  }),
  // The publish date is sent as an ISO string, or cleared
  toApi: (payload, form) => {
    const mediaDisplay = changedTrekMedia(form, ['photos']);
    return { ...payload, publishedAt: form.publishedAt || null, ...(mediaDisplay.photos ? { mediaDisplay } : {}) };
  },
});

export const { tabFields, allFields, buildInitialData, buildFormData, toPayload, tabOfPath } = engine;
export const BLOG_ENGINE = engine;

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
export function validateBlog(data) {
  const errors = {};
  if (!String(data.title || '').trim()) errors.title = 'Enter the post title';
  if (!String(data.slug || '').trim()) errors.slug = 'Enter a URL slug';
  else if (!SLUG_RE.test(data.slug)) errors.slug = 'Use lowercase letters, numbers and single hyphens only';
  if (!data.category) errors.category = 'Choose a category';
  if (String(data.excerpt || '').length > 400) errors.excerpt = 'Summary must be 400 characters or fewer';

  const canonical = getAt(data, 'seo.canonicalUrl');
  if (!isBlank(canonical) && !isUrl(canonical)) errors['seo.canonicalUrl'] = 'Enter a full link starting with http:// or https://';
  if (String(getAt(data, 'seo.metaTitle') || '').length > 120) errors['seo.metaTitle'] = 'SEO title must be 120 characters or fewer';
  if (String(getAt(data, 'seo.metaDescription') || '').length > 320) errors['seo.metaDescription'] = 'SEO description must be 320 characters or fewer';

  const hasText = (data.sections || []).some((s) => !isBlank(s?.body) || (Array.isArray(s?.bullets) && s.bullets.some((b) => !isBlank(b))));
  if (data.status === 'PUBLISHED' && !hasText) errors.sections = 'Write some article content before publishing, or save it as a draft';
  if (data.status === 'SCHEDULED') {
    if (!data.publishedAt) errors.publishedAt = 'Choose the date and time this post should go live';
    else if (new Date(data.publishedAt).getTime() <= Date.now()) errors.publishedAt = 'Choose a date and time in the future for a scheduled post';
  }
  return errors;
}
