/**
 * Blog helpers shared by the API (what gets stored / served) and the admin editor (live SEO hints).
 * Pure functions, no dependencies, so they behave identically on both sides.
 *
 * A post is a flat document:
 *   { title, slug, excerpt, category, tags[], featuredImage, featuredImageAlt,
 *     sections[{ heading, body, bullets[], image, imageAlt }], faqs[{ question, answer }],
 *     seo{ metaTitle, metaDescription, keywords[], ogImage, canonicalUrl },
 *     relatedTrekIds[], relatedRegionIds[], relatedCountryIds[] }
 */

export const BLOG_CATEGORIES = [
  { value: 'trekking-guides', label: 'Trekking guides' },
  { value: 'destination-guides', label: 'Destination guides' },
  { value: 'travel-tips', label: 'Travel tips' },
  { value: 'planning', label: 'Trip planning' },
  { value: 'gear', label: 'Gear & packing' },
  { value: 'safety', label: 'Health & safety' },
  { value: 'culture', label: 'Culture & heritage' },
  { value: 'food', label: 'Food & cuisine' },
  { value: 'wildlife', label: 'Wildlife & nature' },
  { value: 'photography', label: 'Photography' },
  { value: 'stories', label: 'Travel stories' },
];

export const blogCategoryLabel = (value) => BLOG_CATEGORIES.find((c) => c.value === value)?.label || 'Blog';

/** Limits the search engines display before cutting a result off. */
export const SEO_LIMITS = { title: 60, description: 160, descriptionMin: 110, slug: 60 };

const STOPWORDS = new Set(
  (
    'about above after again also always among another around because before being below between both cannot could does doing done down during each ' +
    'either enough even every from further have having here hers herself himself into itself just like make many more most much must myself never only other ' +
    'ours ourselves over same should some such than that their theirs them themselves then there these they this those through under until upon very want ' +
    'wants well were what when where which while who whom whose will with within without would your yours yourself yourselves you the and for are but not ' +
    'was can has had its our out use used using get got one two three may might any all how why too off new'
  ).split(/\s+/)
);

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Plain text: markup and extra whitespace removed (the editor stores plain text, this is a safety net). */
export function plainText(value) {
  return String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[*_`#>]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Cut at a word boundary, adding an ellipsis only when something was removed. */
export function clip(text, max) {
  const t = plainText(text);
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.\-–—]+$/, '')}…`;
}

/**
 * A title that fits the search-result limit. Long titles are shortened at their natural break
 * ("Packing list: what to bring" -> "Packing list") before falling back to a plain clip with an ellipsis.
 */
export function shortTitle(text, max) {
  const t = plainText(text);
  if (t.length <= max) return t;
  const lead = t.split(/\s*[:|–—]\s+/)[0];
  if (lead.length >= 20 && lead.length <= max) return lead;
  return clip(t, max);
}

/** First sentence(s) that fit in `max` characters, ending on a full stop when possible. */
function leadSentences(text, max) {
  const t = plainText(text);
  if (t.length <= max) return t;
  const sentences = t.match(/[^.!?]+[.!?]+(?=\s|$)/g) || [];
  let out = '';
  for (const s of sentences) {
    const next = `${out}${out ? ' ' : ''}${s.trim()}`;
    if (next.length > max) break;
    out = next;
  }
  return out.length >= max * 0.5 ? out : clip(t, max);
}

const sectionsOf = (post) => (Array.isArray(post?.sections) ? post.sections.filter(isObj) : []);

/** Every piece of body text, in reading order. */
export function articleText(post) {
  const parts = [];
  for (const s of sectionsOf(post)) {
    parts.push(s.heading, s.body, ...(Array.isArray(s.bullets) ? s.bullets : []));
  }
  return parts.map(plainText).filter(Boolean).join('. ');
}

export function countWords(text) {
  const t = plainText(text);
  return t ? t.split(/\s+/).length : 0;
}

/** Whole article in words: intro + sections + FAQs. */
export function postWordCount(post) {
  const faq = (Array.isArray(post?.faqs) ? post.faqs : []).map((f) => `${f?.question || ''} ${f?.answer || ''}`).join(' ');
  return countWords(`${post?.excerpt || ''} ${articleText(post)} ${faq}`);
}

export const readingMinutes = (words) => Math.max(1, Math.ceil(words / 220));

/** Lowercase url-safe slug. */
export function blogSlug(title) {
  return plainText(title)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '');
}

function topWords(text, limit) {
  const counts = new Map();
  for (const word of plainText(text).toLowerCase().match(/[a-zà-ÿ]{4,}/g) || []) {
    if (STOPWORDS.has(word)) continue;
    counts.set(word, (counts.get(word) || 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([w]) => w);
}

/**
 * Search metadata derived from the content itself. Used wherever the editor left a field empty, so every
 * published post has a sensible title, description, keywords and share image without any manual SEO work.
 */
export function autoSeo(post) {
  const title = plainText(post?.title);
  const firstBody = sectionsOf(post).map((s) => plainText(s.body)).find(Boolean) || '';
  const excerpt = plainText(post?.excerpt);

  const description = leadSentences(excerpt.length >= SEO_LIMITS.descriptionMin * 0.7 ? excerpt : `${excerpt} ${firstBody}`.trim(), SEO_LIMITS.description - 5);

  const keywords = [];
  const add = (k) => {
    const v = plainText(k).toLowerCase();
    if (v && v.length <= 60 && !keywords.includes(v)) keywords.push(v);
  };
  (Array.isArray(post?.tags) ? post.tags : []).forEach(add);
  if (post?.category) add(blogCategoryLabel(post.category));
  // Frequent words fill the remaining slots, but never as fragments of a phrase we already have
  // ("base" and "camp" next to "everest base camp" add nothing).
  topWords(`${title} ${title} ${articleText(post)}`, 12).forEach((w) => {
    if (!keywords.some((k) => k.split(/[^a-zà-ÿ0-9]+/).includes(w))) add(w);
  });

  return {
    metaTitle: shortTitle(title, SEO_LIMITS.title),
    metaDescription: description,
    keywords: keywords.slice(0, 8),
    ogImage: post?.featuredImage || sectionsOf(post).find((s) => s.image)?.image || '',
  };
}

/** What the website uses: the editor's value when set, otherwise the automatic one. */
export function effectiveSeo(post) {
  const auto = autoSeo(post);
  const own = isObj(post?.seo) ? post.seo : {};
  const pick = (v, fallback) => (plainText(v) ? plainText(v) : fallback);
  return {
    metaTitle: pick(own.metaTitle, auto.metaTitle),
    metaDescription: pick(own.metaDescription, auto.metaDescription),
    keywords: Array.isArray(own.keywords) && own.keywords.filter(Boolean).length ? own.keywords.filter(Boolean) : auto.keywords,
    ogImage: pick(typeof own.ogImage === 'string' ? own.ogImage : own.ogImage?.url, auto.ogImage),
    canonicalUrl: plainText(own.canonicalUrl),
    noindex: Boolean(own.noindex),
  };
}

const has = (text, phrase) => Boolean(phrase) && plainText(text).toLowerCase().includes(String(phrase).toLowerCase());

/**
 * Editor checklist. Each check is `good | warn | bad` with a plain-language hint.
 * The score is the weighted share of passed checks (warnings count half).
 */
export function analyzeSeo(post) {
  const seo = effectiveSeo(post);
  const words = postWordCount(post);
  const sections = sectionsOf(post);
  const headed = sections.filter((s) => plainText(s.heading)).length;
  const images = sections.filter((s) => s.image);
  const altMissing = images.filter((s) => !plainText(s.imageAlt)).length + (post?.featuredImage && !plainText(post?.featuredImageAlt) ? 1 : 0);
  const keyword = seo.keywords[0] || '';
  const links = (post?.relatedTrekIds?.length || 0) + (post?.relatedRegionIds?.length || 0) + (post?.relatedCountryIds?.length || 0);
  const faqs = (Array.isArray(post?.faqs) ? post.faqs : []).filter((f) => plainText(f?.question) && plainText(f?.answer)).length;
  const slug = String(post?.slug || '');

  const check = (id, weight, label, status, detail) => ({ id, weight, label, status, detail });
  const lenStatus = (n, lo, hi, okLo = lo * 0.7) => (n >= lo && n <= hi ? 'good' : n >= okLo && n <= hi * 1.15 ? 'warn' : 'bad');

  const checks = [
    check('title', 2, 'Search title length', lenStatus(seo.metaTitle.length, 30, SEO_LIMITS.title, 20), `${seo.metaTitle.length} characters. Aim for 30 to ${SEO_LIMITS.title} so Google does not cut it off.`),
    check(
      'description',
      2,
      'Search description length',
      lenStatus(seo.metaDescription.length, SEO_LIMITS.descriptionMin, SEO_LIMITS.description, 70),
      `${seo.metaDescription.length} characters. Aim for ${SEO_LIMITS.descriptionMin} to ${SEO_LIMITS.description}.`
    ),
    check(
      'keyword-title',
      2,
      'Main keyword in the title',
      !keyword ? 'warn' : has(seo.metaTitle, keyword) || has(post?.title, keyword) ? 'good' : 'warn',
      keyword ? `Main keyword: "${keyword}". Using it in the title helps people and search engines see the topic.` : 'Add at least one keyword.'
    ),
    check(
      'keyword-intro',
      1,
      'Main keyword in the introduction',
      !keyword ? 'warn' : has(`${post?.excerpt || ''} ${sections[0]?.body || ''}`, keyword) ? 'good' : 'warn',
      'Mention the topic naturally in the first paragraph.'
    ),
    check('length', 3, 'Article length', words >= 600 ? 'good' : words >= 300 ? 'warn' : 'bad', `${words} words. Helpful guides usually run 600 words or more.`),
    check('headings', 2, 'Clear section headings', headed >= 3 ? 'good' : headed >= 1 ? 'warn' : 'bad', `${headed} headed section${headed === 1 ? '' : 's'}. Three or more make long posts easy to scan.`),
    check('excerpt', 1, 'Summary written', plainText(post?.excerpt).length >= 60 ? 'good' : plainText(post?.excerpt) ? 'warn' : 'bad', 'A short summary appears on cards and is the base for the search description.'),
    check('image', 2, 'Cover image', post?.featuredImage ? 'good' : 'bad', 'A cover image is used on cards and when the post is shared.'),
    check('alt', 1, 'Image descriptions (alt text)', altMissing === 0 ? 'good' : 'warn', altMissing === 0 ? 'Every image has a description.' : `${altMissing} image${altMissing === 1 ? ' is' : 's are'} missing a description for screen readers and search.`),
    check('links', 2, 'Links to treks or places', links >= 1 ? 'good' : 'warn', 'Link the post to a related trek, region or country so readers (and search engines) can move on.'),
    check('faq', 1, 'Questions & answers', faqs >= 2 ? 'good' : 'warn', 'Two or more questions can appear as rich results in Google.'),
    check('slug', 1, 'Short, readable URL', slug && slug.length <= SEO_LIMITS.slug ? 'good' : 'warn', `${slug.length} characters. Keep the address short and descriptive.`),
  ];

  const max = checks.reduce((n, c) => n + c.weight, 0);
  const got = checks.reduce((n, c) => n + c.weight * (c.status === 'good' ? 1 : c.status === 'warn' ? 0.5 : 0), 0);
  return { score: Math.round((got / max) * 100), checks, words, readingMinutes: readingMinutes(words) };
}
