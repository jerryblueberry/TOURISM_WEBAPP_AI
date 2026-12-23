/**
 * SEO checklist (Admin > SEO checklist).
 *
 * Two kinds of items:
 *  - automatic checks: the admin page reads the live website and judges every page with `evaluatePage`
 *  - manual tasks: things only a person can do (Search Console, Google Business Profile...). Ticks are saved
 *    in `CompanySettings.features.seoChecklist = { [taskId]: ISO date }` so every admin sees the same progress.
 *
 * The page extracts plain "facts" from each page's HTML in the browser; everything below works on those facts,
 * so the rules can be unit tested without a DOM.
 */

export const TITLE_MAX = 60;
export const TITLE_MIN = 20;
export const DESCRIPTION_MAX = 160;
export const DESCRIPTION_MIN = 70;

/** Tasks that need a person. Order is the order shown. */
export const SEO_MANUAL_TASKS = [
  {
    id: 'search-console',
    label: 'Add your website to Google Search Console',
    help: 'Free tool from Google. It shows which pages are on Google and warns you about problems. Choose "Domain" and follow the steps to verify the website.',
    href: 'https://search.google.com/search-console',
    linkLabel: 'Open Search Console',
  },
  {
    id: 'sitemap-submitted',
    label: 'Send your sitemap to Google',
    help: 'In Search Console open "Sitemaps", type sitemap.xml and press Submit. Google then finds every trek, region and blog post faster.',
    href: 'https://search.google.com/search-console/sitemaps',
    linkLabel: 'Open Sitemaps',
  },
  {
    id: 'business-profile',
    label: 'Claim your Google Business Profile',
    help: 'This is the listing that appears on Google Maps and next to your name in search. Add your office address, opening hours, phone and photos.',
    href: 'https://www.google.com/business/',
    linkLabel: 'Open Business Profile',
  },
  {
    id: 'bing',
    label: 'Add the website to Bing Webmaster Tools',
    help: 'Bing also powers DuckDuckGo and other search engines. You can import your Search Console setup in one click.',
    href: 'https://www.bing.com/webmasters',
    linkLabel: 'Open Bing Webmaster Tools',
  },
  {
    id: 'speed',
    label: 'Test the speed of your homepage and one trek page',
    help: 'Paste the page address into PageSpeed Insights. Look for a green mobile score. Slow pages rank lower and lose visitors.',
    href: 'https://pagespeed.web.dev/',
    linkLabel: 'Open PageSpeed Insights',
  },
  {
    id: 'mobile',
    label: 'Look at the website on a real phone',
    help: 'Most travellers browse on mobile. Open the homepage, a trek page and the contact form, and check text is readable and buttons are easy to tap.',
  },
  {
    id: 'share-preview',
    label: 'Share a trek link on WhatsApp or Facebook',
    help: 'Check that the preview shows the right photo and title. This is what people see before they click.',
  },
  {
    id: 'reviews',
    label: 'Ask recent travellers for a Google review',
    help: 'Reviews build trust and help your Business Profile show up. Send the review link by email or WhatsApp after each trek.',
  },
];

export const SEO_MANUAL_TASK_IDS = SEO_MANUAL_TASKS.map((t) => t.id);

export function isSeoTaskId(id) {
  return SEO_MANUAL_TASK_IDS.includes(id);
}

/** Which kind of page a path is, so the report can be grouped and the right editor linked. */
export const PAGE_GROUPS = [
  { id: 'home', label: 'Homepage', admin: null },
  { id: 'main', label: 'Main pages', admin: null },
  { id: 'country', label: 'Countries', admin: '/admin/countries' },
  { id: 'region', label: 'Regions', admin: '/admin/regions' },
  { id: 'trek', label: 'Treks', admin: '/admin/treks' },
  { id: 'blog', label: 'Blog posts', admin: '/admin/blog' },
  { id: 'other', label: 'Other pages', admin: null },
];

const MAIN_PAGES = new Set(['treks', 'regions', 'gallery', 'travel-styles', 'blog', 'travel-info', 'contact']);

export function groupForPath(path) {
  const parts = String(path || '/').split('?')[0].split('/').filter(Boolean);
  if (parts.length === 0) return 'home';
  if (parts[0] === 'blog' && parts.length === 2) return 'blog';
  if (parts.length === 1) return MAIN_PAGES.has(parts[0]) ? 'main' : 'country';
  if (parts[0] === 'about') return 'main';
  if (MAIN_PAGES.has(parts[0]) || ['tours', 'styles', 'category', 'activities', 'resources'].includes(parts[0])) return 'other';
  if (parts.length === 2) return 'region';
  if (parts.length === 3) return 'trek';
  return 'other';
}

const norm = (s) => String(s || '').trim().replace(/\s+/g, ' ');
const stripSlash = (p) => (p.length > 1 ? p.replace(/\/+$/, '') : p);

function canonicalPath(canonical) {
  try {
    return stripSlash(new URL(canonical, 'http://x').pathname);
  } catch {
    return null;
  }
}

/**
 * The checks shown on the page. `evaluate(facts, ctx)` returns null when the page passes, or
 * { level: 'warn' | 'fail', message } with a plain-English reason.
 * `facts` = { status, title, description, h1Count, canonical, jsonLdTypes[], ogImage, noindex, imagesWithoutAlt }
 * `ctx` = { path, group, titleCounts: Map, descriptionCounts: Map }
 */
export const PAGE_CHECKS = [
  {
    id: 'loads',
    label: 'Every page opens without errors',
    help: 'A page that shows an error cannot appear on Google. Open it, then fix or unpublish the item.',
    evaluate: (f) => (f.status >= 200 && f.status < 400 ? null : { level: 'fail', message: `The page returned an error (${f.status || 'no response'})` }),
  },
  {
    id: 'title',
    label: 'Every page has a clear title',
    help: `The title is the blue link on Google. Keep it between ${TITLE_MIN} and ${TITLE_MAX} characters and mention what the page is about. For treks, regions, countries and blog posts, change it in the SEO section of the editor.`,
    evaluate: (f) => {
      const t = norm(f.title);
      if (!t) return { level: 'fail', message: 'No title' };
      if (t.length > TITLE_MAX) return { level: 'warn', message: `Title is ${t.length} characters. Google may cut it after ${TITLE_MAX}` };
      if (t.length < TITLE_MIN) return { level: 'warn', message: `Title is only ${t.length} characters. Add more detail` };
      return null;
    },
  },
  {
    id: 'title-unique',
    label: 'No two pages share a title',
    help: 'Pages with the same title compete with each other. Give each trek and region its own SEO title.',
    evaluate: (f, ctx) => {
      const t = norm(f.title).toLowerCase();
      if (!t) return null;
      const n = ctx.titleCounts.get(t) || 0;
      return n > 1 ? { level: 'fail', message: `${n} pages use this same title` } : null;
    },
  },
  {
    id: 'description',
    label: 'Every page has a description of the right length',
    help: `The description is the grey text under the title on Google. Aim for ${DESCRIPTION_MIN} to ${DESCRIPTION_MAX} characters that make a traveller want to click.`,
    evaluate: (f) => {
      const d = norm(f.description);
      if (!d) return { level: 'fail', message: 'No description' };
      if (d.length > DESCRIPTION_MAX) return { level: 'warn', message: `Description is ${d.length} characters. Google may cut it after ${DESCRIPTION_MAX}` };
      if (d.length < DESCRIPTION_MIN) return { level: 'warn', message: `Description is only ${d.length} characters. Add more detail` };
      return null;
    },
  },
  {
    id: 'description-unique',
    label: 'No two pages share a description',
    help: 'Repeated descriptions look like copied content. Write one sentence that is true only for that page.',
    evaluate: (f, ctx) => {
      const d = norm(f.description).toLowerCase();
      if (!d) return null;
      const n = ctx.descriptionCounts.get(d) || 0;
      return n > 1 ? { level: 'warn', message: `${n} pages use this same description` } : null;
    },
  },
  {
    id: 'h1',
    label: 'Each page has exactly one main heading',
    help: 'The main heading (H1) tells visitors and Google what the page is. Use one per page; use smaller headings for the sections below it.',
    evaluate: (f) => {
      if (f.h1Count === 1) return null;
      if (f.h1Count === 0) return { level: 'fail', message: 'No main heading' };
      return { level: 'warn', message: `${f.h1Count} main headings. Keep just one` };
    },
  },
  {
    id: 'canonical',
    label: 'Each page names its own address (canonical)',
    help: 'A canonical address tells Google which version of a page is the real one when the same page can be reached in several ways.',
    evaluate: (f, ctx) => {
      if (!f.canonical) return { level: 'warn', message: 'No canonical address' };
      const cp = canonicalPath(f.canonical);
      if (cp !== null && cp !== stripSlash(ctx.path.split('?')[0])) return { level: 'warn', message: `Points to a different page (${cp})` };
      return null;
    },
  },
  {
    id: 'structured-data',
    label: 'Pages carry structured data for rich results',
    help: 'Structured data (JSON-LD) lets Google show stars, prices and trip details in results. Treks, regions, countries and blog posts should have it.',
    evaluate: (f, ctx) => {
      if (ctx.group === 'other' || ctx.group === 'main') return null;
      return f.jsonLdTypes.length ? null : { level: 'warn', message: 'No structured data found' };
    },
  },
  {
    id: 'share-image',
    label: 'Pages have a picture for social sharing',
    help: 'This picture shows when someone shares the link on WhatsApp, Facebook or X. Set an image on the item or the site default is used.',
    evaluate: (f) => (f.ogImage ? null : { level: 'warn', message: 'No share picture' }),
  },
  {
    id: 'alt',
    label: 'Images have alt text',
    help: 'Alt text describes a picture for people using screen readers and for Google Images. Add it where you upload the image.',
    evaluate: (f) => (f.imagesWithoutAlt > 0 ? { level: 'warn', message: `${f.imagesWithoutAlt} image${f.imagesWithoutAlt === 1 ? '' : 's'} without alt text` } : null),
  },
  {
    id: 'indexable',
    label: 'Pages are allowed to appear on Google',
    help: 'A "noindex" setting hides a page from Google. Only use it on pages you want kept private.',
    evaluate: (f) => (f.noindex ? { level: 'fail', message: 'Hidden from Google (noindex)' } : null),
  },
];

/** Run every check on every page. `pages` = [{ path, facts }]. */
export function evaluatePages(pages) {
  const titleCounts = new Map();
  const descriptionCounts = new Map();
  for (const { facts } of pages) {
    const t = norm(facts.title).toLowerCase();
    const d = norm(facts.description).toLowerCase();
    if (t) titleCounts.set(t, (titleCounts.get(t) || 0) + 1);
    if (d) descriptionCounts.set(d, (descriptionCounts.get(d) || 0) + 1);
  }
  return pages.map(({ path, facts }) => {
    const group = groupForPath(path);
    const ctx = { path, group, titleCounts, descriptionCounts };
    const issues = [];
    for (const check of PAGE_CHECKS) {
      const found = check.evaluate(facts, ctx);
      if (found) issues.push({ checkId: check.id, ...found });
    }
    const worst = issues.some((i) => i.level === 'fail') ? 'fail' : issues.length ? 'warn' : 'pass';
    return { path, group, facts, issues, level: worst };
  });
}

/** Per check: how many pages pass / warn / fail, and which pages. */
export function summariseChecks(results) {
  return PAGE_CHECKS.map((check) => {
    const affected = [];
    for (const r of results) {
      const issue = r.issues.find((i) => i.checkId === check.id);
      if (issue) affected.push({ path: r.path, group: r.group, level: issue.level, message: issue.message });
    }
    const fail = affected.filter((a) => a.level === 'fail').length;
    const warn = affected.length - fail;
    return {
      id: check.id,
      label: check.label,
      help: check.help,
      total: results.length,
      fail,
      warn,
      pass: results.length - affected.length,
      level: fail ? 'fail' : warn ? 'warn' : 'pass',
      affected,
    };
  });
}

/** 0-100: share of page checks that pass, counting a warning as half. */
export function seoScore(results) {
  const total = results.length * PAGE_CHECKS.length;
  if (!total) return 0;
  let points = 0;
  for (const r of results) {
    for (const check of PAGE_CHECKS) {
      const issue = r.issues.find((i) => i.checkId === check.id);
      points += !issue ? 1 : issue.level === 'warn' ? 0.5 : 0;
    }
  }
  return Math.round((points / total) * 100);
}

/** robots.txt text -> { blocksAll, hasSitemap } */
export function analyseRobots(text) {
  const lines = String(text || '').split(/\r?\n/).map((l) => l.trim());
  let inStar = false;
  let blocksAll = false;
  let hasSitemap = false;
  for (const line of lines) {
    const lower = line.toLowerCase();
    if (lower.startsWith('user-agent:')) inStar = lower.slice(11).trim() === '*';
    else if (inStar && lower.startsWith('disallow:') && lower.slice(9).trim() === '/') blocksAll = true;
    else if (lower.startsWith('sitemap:')) hasSitemap = true;
  }
  return { blocksAll, hasSitemap };
}

/** sitemap.xml text -> list of <loc> urls */
export function parseSitemapUrls(xml) {
  return [...String(xml || '').matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
}
