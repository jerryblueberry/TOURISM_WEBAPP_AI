import { prisma } from '../../../lib/prisma.js';

function flattenJson(value, prefix = '') {
  if (value == null) return [];
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return [`${prefix}${value}`];
  }
  if (Array.isArray(value)) {
    return value.flatMap((v, i) => flattenJson(v, prefix ? `${prefix}[${i}] ` : ''));
  }
  if (typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) => flattenJson(v, `${prefix}${k}: `));
  }
  return [];
}

export async function loadTrekDocs() {
  const treks = await prisma.trek.findMany({
    where: { visible: true, deletedAt: null },
    include: {
      itineraryDays: { orderBy: { dayNumber: 'asc' } },
      faqs: { orderBy: { sortOrder: 'asc' } },
      country: { select: { name: true, slug: true } },
      region: { select: { name: true, slug: true } },
      departures: { where: { status: { in: ['OPEN', 'LIMITED'] } }, take: 8, orderBy: { startDate: 'asc' } },
    },
  });

  const docs = [];
  for (const trek of treks) {
    const href =
      trek.country?.slug && trek.region?.slug
        ? `/${trek.country.slug}/${trek.region.slug}/${trek.slug}`
        : `/${trek.slug}`;
    const baseMeta = {
      entityType: 'trek',
      entityId: trek.id,
      slug: trek.slug,
      title: trek.title,
      href,
    };

    const overviewParts = [
      `Trek: ${trek.title}`,
      trek.subtitle && `Subtitle: ${trek.subtitle}`,
      trek.summary && `Summary: ${trek.summary}`,
      trek.overview && `Overview: ${trek.overview}`,
      trek.difficulty && `Difficulty: ${trek.difficulty}`,
      trek.durationDays && `Duration: ${trek.durationDays} days`,
      trek.maxAltitudeM && `Max altitude: ${trek.maxAltitudeM} m`,
      trek.priceFrom != null && `Price from: ${trek.currency || 'USD'} ${trek.priceFrom}`,
      trek.bestMonths?.length && `Best months: ${trek.bestMonths.join(', ')}`,
      trek.country?.name && `Country: ${trek.country.name}`,
      trek.region?.name && `Region: ${trek.region.name}`,
      `Page: ${href}`,
      ...flattenJson(trek.content, ''),
      ...flattenJson(trek.pricing, 'Pricing '),
      ...flattenJson(trek.industry, ''),
    ].filter(Boolean);

    docs.push({
      ...baseMeta,
      section: 'Overview',
      pageContent: overviewParts.join('\n'),
    });

    if (trek.itineraryDays?.length) {
      for (const day of trek.itineraryDays) {
        docs.push({
          ...baseMeta,
          section: `Itinerary Day ${day.dayNumber}`,
          pageContent: [
            `Day ${day.dayNumber}: ${day.title}`,
            day.altitude != null && `Altitude: ${day.altitude} m`,
            day.distanceKm != null && `Distance: ${day.distanceKm} km`,
            day.description,
            day.accommodation && `Stay: ${day.accommodation}`,
            day.meals && `Meals: ${day.meals}`,
          ]
            .filter(Boolean)
            .join('\n'),
        });
      }
    }

    if (trek.faqs?.length) {
      docs.push({
        ...baseMeta,
        section: 'FAQ',
        pageContent: trek.faqs.map((f) => `Q: ${f.question}\nA: ${f.answer}`).join('\n\n'),
      });
    }

    if (trek.departures?.length) {
      docs.push({
        ...baseMeta,
        section: 'Departures',
        pageContent: trek.departures
          .map(
            (d) =>
              `Departure ${d.startDate.toISOString().slice(0, 10)}: ${d.seatsLeft}/${d.seats} seats, ${d.currency} ${d.price ?? 'TBD'} (${d.status})`
          )
          .join('\n'),
      });
    }
  }
  return docs;
}

export async function loadCountryDocs() {
  const rows = await prisma.country.findMany({
    where: { visible: true },
  });
  return rows.map((c) => ({
    entityType: 'country',
    entityId: c.id,
    slug: c.slug,
    title: c.name,
    href: `/${c.slug}`,
    section: 'Country',
    pageContent: [`Country: ${c.name}`, `Page: /${c.slug}`, ...flattenText(c.content), ...flattenText(c.stats), ...flattenText(c.meta)].join('\n'),
  }));
}

export async function loadRegionDocs() {
  const rows = await prisma.region.findMany({
    where: { visible: true },
    include: { country: { select: { name: true, slug: true } } },
  });
  return rows.map((r) => ({
    entityType: 'region',
    entityId: r.id,
    slug: r.slug,
    title: r.name,
    href: r.country?.slug ? `/${r.country.slug}/${r.slug}` : `/${r.slug}`,
    section: 'Region',
    pageContent: [
      `Region: ${r.name}`,
      r.country?.name && `Country: ${r.country.name}`,
      r.country?.slug && `Page: /${r.country.slug}/${r.slug}`,
      ...flattenText(r.content),
      ...flattenText(r.meta),
    ]
      .filter(Boolean)
      .join('\n'),
  }));
}

export async function loadTourDocs() {
  const rows = await prisma.tour.findMany({
    where: { visible: true },
    include: {
      country: { select: { name: true, slug: true } },
      region: { select: { name: true, slug: true } },
    },
  });
  const docs = [];
  for (const t of rows) {
    const href = t.slug ? `/tours/${t.slug}` : '/tours';
    const content = t.content && typeof t.content === 'object' ? t.content : {};
    const base = {
      entityType: 'tour',
      entityId: t.id,
      slug: t.slug,
      title: t.title,
      href,
    };
    docs.push({
      ...base,
      section: 'Tour',
      pageContent: [
        `Tour: ${t.title}`,
        `Page: ${href}`,
        t.type && `Type: ${t.type}`,
        content.subtitle && `Subtitle: ${content.subtitle}`,
        content.shortDescription && `Summary: ${content.shortDescription}`,
        content.longDescription && `Description: ${content.longDescription}`,
        content.destination && `Destination: ${content.destination}`,
        content.difficulty && `Difficulty: ${content.difficulty}`,
        content.durationDays && `Duration: ${content.durationDays} days`,
        content.durationNights && `Nights: ${content.durationNights}`,
        t.country?.name && `Country: ${t.country.name}`,
        t.region?.name && `Region: ${t.region.name}`,
        ...flattenText(content.highlights, 'Highlight'),
        ...flattenText(content.included, 'Included'),
        ...flattenText(content.excluded, 'Not included'),
        ...flattenText(content.bestTime, 'Best time'),
        ...flattenText(content.physicalRequirement, 'Physical requirement'),
        ...flattenText(content.groupSize, 'Group size'),
        ...flattenText(content.accommodation, 'Accommodation'),
        ...flattenText(content.meals, 'Meals'),
        ...flattenText(content.transportation, 'Transport'),
        ...flattenText(content.guide, 'Guide'),
        ...flattenText(t.pricing, 'Pricing'),
      ]
        .filter(Boolean)
        .join('\n'),
    });
    if (Array.isArray(content.itinerary) && content.itinerary.length) {
      docs.push({
        ...base,
        section: 'Itinerary',
        pageContent: content.itinerary
          .map((day, i) => {
            const meals =
              day.meals && typeof day.meals === 'object'
                ? Object.entries(day.meals)
                    .filter(([, on]) => on)
                    .map(([name]) => name)
                    .join(', ')
                : day.meals;
            return [
              `Day ${day.day || day.dayNumber || i + 1}: ${day.title || ''}`.trim(),
              day.description,
              Array.isArray(day.activities) && day.activities.length && `Activities: ${day.activities.join(', ')}`,
              meals && `Meals: ${meals}`,
              day.accommodation && `Stay: ${day.accommodation}`,
            ]
              .filter(Boolean)
              .join('\n');
          })
          .join('\n\n'),
      });
    }
  }
  return docs;
}

export async function loadCompanyDocs() {
  const company = await prisma.companySettings.findUnique({ where: { id: 'company' } });
  if (!company) return [];
  const b = company.branding && typeof company.branding === 'object' ? company.branding : {};
  const address = [b.contactAddress, b.contactAddressLine2, b.contactCity, b.contactCountry]
    .filter(Boolean)
    .join(', ');
  const docs = [
    {
      entityType: 'company',
      entityId: company.id,
      slug: 'company',
      title: `${company.name} — office location & contact`,
      href: '/',
      section: 'Contact & location',
      pageContent: [
        `Company: ${company.name}`,
        'Topic: office location, address, phone, email, where we are based',
        address && `Office address: ${address}`,
        b.contactAddress && `Street / area: ${b.contactAddress}`,
        b.contactCity && `City: ${b.contactCity}`,
        b.contactCountry && `Country: ${b.contactCountry}`,
        b.contactPhone && `Phone: ${b.contactPhone}`,
        b.whatsapp && `WhatsApp: ${b.whatsapp}`,
        b.contactEmail && `Email: ${b.contactEmail}`,
        b.contactWebsite && `Website: ${b.contactWebsite}`,
        b.officeHours && `Office hours: ${b.officeHours}`,
        'We are a trekking agency based in Kathmandu, Nepal. Travelers can visit or contact us for bookings and trek planning.',
        'FAQ: Where is Yatra Himalaya located? → Tarkeshwar-11 (Ananda Tole), Kathmandu, Nepal.',
        'FAQ: How can I contact the office? → Call or WhatsApp the contact phone, or email the contact email.',
        'FAQ: Do you rent trek gear? → Yes. Sleeping bags, down jackets, poles, boots and more. Request online at /resources/gear or ask this assistant. Pay and collect at the Kathmandu office.',
      ]
        .filter(Boolean)
        .join('\n'),
    },
    {
      entityType: 'company',
      entityId: company.id,
      slug: 'company',
      title: company.name,
      href: '/',
      section: 'About',
      pageContent: [
        `Agency: ${company.name}`,
        b.siteName && `Site name: ${b.siteName}`,
        `Default language: ${company.defaultLang}`,
        `Default currency: ${company.defaultCurrency}`,
        ...flattenJson(company.features, 'Feature '),
        ...flattenJson(
          {
            social: b.social,
          },
          ''
        ),
      ]
        .filter(Boolean)
        .join('\n'),
    },
  ];
  return docs;
}

/**
 * Plain text from stored JSON for the newer sources: skips images, links, ids and other keys a traveller
 * would never ask about, so they do not crowd out real content.
 */
const SKIP_KEYS = /^(id|_id|slug|legacyId)$|image|img|url|src|href|icon|gallery|media|thumbnail|video|translations|seo|keywords|canonical|noindex/i;

function humanKey(key) {
  return String(key)
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/^./, (c) => c.toUpperCase());
}

export function flattenText(value, label = '', depth = 0) {
  if (value == null || depth > 6) return [];
  if (typeof value === 'string') {
    const t = value.replace(/\s+/g, ' ').trim();
    if (t.length < 2 || /^(https?:)?\/\//.test(t) || /^\/[\w\-/]*$/.test(t)) return [];
    return [label ? `${label}: ${t}` : t];
  }
  if (typeof value === 'number' || typeof value === 'boolean') return label ? [`${label}: ${value}`] : [];
  if (Array.isArray(value)) return value.flatMap((v) => flattenText(v, label, depth + 1));
  if (typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) => (SKIP_KEYS.test(k) ? [] : flattenText(v, humanKey(k), depth + 1)));
  }
  return [];
}

export async function loadBlogDocs() {
  const rows = await prisma.blog.findMany({
    where: { visible: true, status: 'PUBLISHED' },
  });
  return rows.map((b) => ({
    entityType: 'blog',
    entityId: b.id,
    slug: b.slug,
    title: b.title,
    href: `/blog/${b.slug}`,
    section: 'Blog post',
    pageContent: [
      `Blog post: ${b.title}`,
      b.category && `Category: ${b.category}`,
      b.excerpt && `Summary: ${b.excerpt}`,
      b.tags?.length && `Tags: ${b.tags.join(', ')}`,
      ...flattenText(b.content),
    ]
      .filter(Boolean)
      .join('\n'),
  }));
}

export async function loadTravelInfoDocs() {
  const rows = await prisma.travelInfo.findMany({
    where: { visible: true, status: 'PUBLISHED' },
  });
  return rows.map((t) => ({
    entityType: 'travelInfo',
    entityId: t.id,
    slug: t.slug,
    title: t.title,
    href: `/travel-info/${t.slug}`,
    section: t.category || 'Travel info',
    pageContent: [
      `Travel guide: ${t.title}`,
      t.category && `Category: ${t.category}`,
      ...flattenText(t.content),
      ...flattenText(t.sections),
      ...flattenText(t.practicalInfo),
    ]
      .filter(Boolean)
      .join('\n'),
  }));
}

export async function loadTravelStyleDocs() {
  const rows = await prisma.travelStyle.findMany({
    where: { visible: true, status: 'PUBLISHED' },
  });
  return rows.map((s) => ({
    entityType: 'style',
    entityId: s.id,
    slug: s.slug,
    title: s.name,
    href: `/styles/${s.slug}`,
    section: 'Travel style',
    pageContent: [`Travel style: ${s.name}`, ...flattenText(s.hero), ...flattenText(s.content)].filter(Boolean).join('\n'),
  }));
}

export async function loadGearDocs() {
  const rows = await prisma.gearItem.findMany({
    where: { visible: true, status: 'PUBLISHED' },
    orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
  });
  return rows.map((g) => ({
    entityType: 'gear',
    entityId: g.id,
    slug: g.slug,
    title: g.title,
    href: '/resources/gear',
    section: 'Rental gear',
    pageContent: [
      `Rental gear: ${g.title}`,
      `Category: ${String(g.category).toLowerCase()}`,
      g.description && `Description: ${g.description}`,
      Array.isArray(g.sizes) && g.sizes.length && `Sizes: ${g.sizes.join(', ')}`,
      `Rental price: ${g.currency} ${g.dailyRate} per day`,
      g.deposit ? `Refundable deposit: ${g.currency} ${g.deposit}` : null,
      'Request gear online at /resources/gear or ask this assistant. Pay and collect at the Kathmandu office.',
    ]
      .filter(Boolean)
      .join('\n'),
  }));
}

/** Answers written by the team (Admin > Chatbot > Your answers). */
export function entryToDoc(entry) {
  return {
    entityType: 'custom',
    entityId: entry.id,
    slug: null,
    title: entry.question,
    href: entry.href || null,
    section: entry.category || 'General',
    pageContent: `Q: ${entry.question}\nA: ${entry.answer}`,
  };
}

export async function loadCustomDocs() {
  const rows = await prisma.knowledgeEntry.findMany({ where: { active: true }, orderBy: { createdAt: 'asc' } });
  return rows.map(entryToDoc);
}

export const ALL_ENTITY_TYPES = ['trek', 'country', 'region', 'tour', 'blog', 'travelInfo', 'style', 'gear', 'company', 'custom'];

const LOADERS = {
  trek: loadTrekDocs,
  country: loadCountryDocs,
  region: loadRegionDocs,
  tour: loadTourDocs,
  blog: loadBlogDocs,
  travelInfo: loadTravelInfoDocs,
  style: loadTravelStyleDocs,
  gear: loadGearDocs,
  company: loadCompanyDocs,
  custom: loadCustomDocs,
};

/** Returns { docs, types } so the caller knows which kinds were really read (used to remove stale chunks). */
export async function loadAllSourceDocs({ entityTypes } = {}) {
  const types = (entityTypes?.length ? entityTypes : ALL_ENTITY_TYPES).filter((t) => LOADERS[t]);
  const docs = [];
  for (const type of types) docs.push(...(await LOADERS[type]()));
  return { docs, types };
}
