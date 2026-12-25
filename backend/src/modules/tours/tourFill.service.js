import { prisma } from '../../lib/prisma.js';
import { getChatModel } from '../chatbot/llm.js';
import { retrieve } from '../chatbot/retrieval/retriever.js';
import { parseFillJson, placeFromTitle } from '../treks/trekFill.service.js';
import { ChatbotError } from '../chatbot/errors.js';
import { CURRENCIES, DIFFICULTIES, PRICE_PER, TOUR_TYPES } from './tour.mapper.js';

/**
 * Draft one tour-form tab from the tour title.
 * Nothing is saved. The admin reviews the fields and presses Create or Update.
 */

export const TOUR_FILL_TABS = ['basic', 'location', 'pricing', 'itinerary', 'inclusions', 'services', 'booking', 'seo'];

const TYPE_ALIASES = {
  'cultural-tour': 'cultural',
  culture: 'cultural',
  'wildlife-tour': 'wildlife',
  'tour-package': 'package',
  'helicopter-tour': 'helicopter',
  'honeymoon-package': 'honeymoon',
  'lodge-package': 'lodge',
  'hotel-package': 'lodge',
};

const TAB_GUIDE = {
  basic:
    'type (trek, tour, cultural, wildlife, safari, package, helicopter, honeymoon, lodge, expedition, other), subtitle, shortDescription (one or two sentences), longDescription (at least 80 words, different from shortDescription)',
  location: 'countryName, regionName, trekTitle (only if this tour follows a saved trek), destination, travelStyles (style names from the catalogue)',
  pricing:
    'priceFrom, currency, pricePer (person, group, package), discount, durationDays, durationNights, difficulty (Easy, Moderate, Challenging, Strenuous, Extreme, N/A), physicalRequirement, groupSizeMin, groupSizeMax, minAge, maxAge, bestTime',
  itinerary:
    'highlights, itinerary: one object per day with title, description, activities, accommodation. Match the saved duration when it is known. Each title names the place or the outing, such as Arrive in Kathmandu. Do not title a day only Day 1.',
  inclusions: 'included, excluded, equipment',
  services:
    'accommodationType, accommodationName, accommodationRating (0 to 5), amenities, accommodationDescription, transportIncluded (true or false), transportType, transportDetails, guideIncluded (true or false), guideType, guideLanguages, mealsIncluded (true or false), mealsType, dietaryOptions',
  booking: 'advanceBookingDays, cancellationPolicy, refundPolicy, terms',
  seo: 'seoTitle (about 60 characters), seoDescription (about 155 characters), keywords',
};

const MIN_FIELDS = {
  basic: 3,
  location: 2,
  pricing: 5,
  itinerary: 2,
  inclusions: 2,
  services: 5,
  booking: 2,
  seo: 2,
};

const clip = (value, max) => String(value ?? '').trim().slice(0, max);

const norm = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

function numeric(value) {
  if (typeof value === 'number') return value;
  if (value === '' || value === null || value === undefined || typeof value === 'boolean') return NaN;
  const match = String(value).replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : NaN;
}

function whole(value, min, max) {
  const n = numeric(value);
  if (!Number.isFinite(n)) return undefined;
  const rounded = Math.round(n);
  if (rounded < min || rounded > max) return undefined;
  return rounded;
}

function money(value) {
  const n = numeric(value);
  if (!Number.isFinite(n) || n < 0 || n > 1e7) return undefined;
  return Math.round(n);
}

function flag(value) {
  if (value === true || value === 'true' || value === 'yes') return true;
  if (value === false || value === 'false' || value === 'no') return false;
  return undefined;
}

function strings(value, maxItems = 8, maxLen = 160) {
  const raw = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/\n|;/) : [];
  const list = [];
  for (const item of raw) {
    const text = String(item ?? '').trim();
    if (!text) continue;
    const parts = text.split(',').map((part) => part.trim()).filter(Boolean);
    const splitList = parts.length > 1 && !text.includes(':') && parts.every((part) => part.length <= 48);
    list.push(...(splitList ? parts : [text]));
  }
  const out = [];
  for (const item of list) {
    const text = clip(item, maxLen);
    if (text && !out.includes(text)) out.push(text);
    if (out.length >= maxItems) break;
  }
  return out;
}

function putText(fields, path, value, max) {
  const text = clip(value, max);
  if (text) fields[path] = text;
}

function putList(fields, path, value, maxItems = 8, maxLen = 160) {
  const list = strings(value, maxItems, maxLen);
  if (list.length) fields[path] = list;
}

function putFlag(fields, path, value) {
  const next = flag(value);
  if (next !== undefined) fields[path] = next;
}

function putWhole(fields, path, value, min, max) {
  const next = whole(value, min, max);
  if (next !== undefined) fields[path] = next;
}

function matchName(list, name, keys = ['name', 'title', 'slug']) {
  const key = norm(name);
  if (!key) return null;
  const exact = list.find((item) => keys.some((field) => norm(item[field]) === key));
  if (exact) return exact;
  const partial = list.filter((item) => keys.some((field) => {
    const value = norm(item[field]);
    return value && (value.includes(key) || key.includes(value));
  }));
  return partial.length === 1 ? partial[0] : null;
}

function tourType(value) {
  const key = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-');
  if (TOUR_TYPES.includes(key)) return key;
  return TYPE_ALIASES[key] || undefined;
}

function difficulty(value) {
  const raw = String(value || '').trim();
  if (!raw) return undefined;
  return DIFFICULTIES.find((item) => item.toLowerCase() === raw.toLowerCase());
}

function itineraryRows(value) {
  const list = Array.isArray(value) ? value : [];
  const out = [];
  for (const row of list) {
    const title = clip(row?.title, 160);
    if (!title) continue;
    out.push({
      title,
      description: clip(row?.description, 1200),
      activities: strings(row?.activities, 8, 80),
      accommodation: clip(row?.accommodation, 120),
    });
    if (out.length >= 60) break;
  }
  return out;
}

/** Keep only fields this tab owns, in the shape the tour form stores. */
export function sanitizeTourTab(tab, raw, catalog = { countries: [], regions: [], treks: [], styles: [] }) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fields = {};

  if (tab === 'basic') {
    const type = tourType(src.type || src.tourType);
    if (type) fields.type = type;
    putText(fields, 'subtitle', src.subtitle, 160);
    putText(fields, 'description', src.shortDescription || src.description, 600);
    putText(fields, 'longDescription', src.longDescription || src.overview, 4000);
  }

  if (tab === 'location') {
    const country = matchName(catalog.countries, src.countryName || src.country);
    if (country) fields.countryId = country.id;
    const regions = country ? catalog.regions.filter((region) => region.countryId === country.id) : catalog.regions;
    const region = matchName(regions, src.regionName || src.region);
    if (region) {
      fields.regionId = region.id;
      if (!fields.countryId) fields.countryId = region.countryId;
    }
    const treks = fields.regionId ? catalog.treks.filter((trek) => trek.regionId === fields.regionId) : catalog.treks;
    const trek = matchName(treks, src.trekTitle || src.trek, ['title', 'slug']);
    if (trek) {
      fields.trekId = trek.id;
      if (!fields.regionId && trek.regionId) fields.regionId = trek.regionId;
      if (!fields.countryId && trek.countryId) fields.countryId = trek.countryId;
    }
    putText(fields, 'destination', src.destination, 160);
    const styles = strings(src.travelStyles, 6, 80)
      .map((name) => matchName(catalog.styles, name)?.slug)
      .filter(Boolean);
    if (styles.length) fields.travelStyles = [...new Set(styles)];
  }

  if (tab === 'pricing') {
    const amount = money(src.priceFrom ?? src.amount);
    if (amount !== undefined) fields['price.amount'] = amount;
    const currency = String(src.currency || '')
      .trim()
      .toUpperCase();
    if (CURRENCIES.includes(currency)) fields['price.currency'] = currency;
    const pricePer = String(src.pricePer || '')
      .trim()
      .toLowerCase();
    if (PRICE_PER.includes(pricePer)) fields['price.pricePer'] = pricePer;
    putWhole(fields, 'price.discount', src.discount, 0, 100);
    putWhole(fields, 'duration.days', src.durationDays ?? src.days, 1, 365);
    putWhole(fields, 'duration.nights', src.durationNights ?? src.nights, 0, 365);
    const level = difficulty(src.difficulty);
    if (level) fields.difficulty = level;
    putText(fields, 'physicalRequirement', src.physicalRequirement || src.fitness, 400);
    const groupMin = whole(src.groupSizeMin, 0, 500);
    const groupMax = whole(src.groupSizeMax, 0, 500);
    if (groupMin !== undefined) fields['groupSize.min'] = groupMin;
    if (groupMax !== undefined && (groupMin === undefined || groupMax >= groupMin)) fields['groupSize.max'] = groupMax;
    const ageMin = whole(src.minAge, 0, 120);
    const ageMax = whole(src.maxAge, 0, 120);
    if (ageMin !== undefined) fields['ageRequirement.min'] = ageMin;
    if (ageMax !== undefined && (ageMin === undefined || ageMax >= ageMin)) fields['ageRequirement.max'] = ageMax;
    putList(fields, 'bestTime', src.bestTime, 6, 80);
  }

  if (tab === 'itinerary') {
    putList(fields, 'highlights', src.highlights, 8, 140);
    const days = itineraryRows(src.itinerary || src.days);
    if (days.length) fields.itinerary = days;
  }

  if (tab === 'inclusions') {
    putList(fields, 'included', src.included, 12, 160);
    putList(fields, 'excluded', src.excluded, 12, 160);
    putList(fields, 'equipment', src.equipment || src.whatToBring, 12, 120);
  }

  if (tab === 'services') {
    putText(fields, 'accommodation.type', src.accommodationType || src.accommodation?.type, 100);
    putText(fields, 'accommodation.name', src.accommodationName || src.accommodation?.name, 200);
    putWhole(fields, 'accommodation.rating', src.accommodationRating ?? src.accommodation?.rating, 0, 5);
    putList(fields, 'accommodation.amenities', src.amenities || src.accommodation?.amenities, 10, 80);
    putText(fields, 'accommodation.description', src.accommodationDescription || src.accommodation?.description, 800);
    putFlag(fields, 'transportation.included', src.transportIncluded ?? src.transportation?.included);
    putText(fields, 'transportation.type', src.transportType || src.transportation?.type, 200);
    putText(fields, 'transportation.details', src.transportDetails || src.transportation?.details, 800);
    putFlag(fields, 'guide.included', src.guideIncluded ?? src.guide?.included);
    putText(fields, 'guide.type', src.guideType || src.guide?.type, 200);
    putList(fields, 'guide.language', src.guideLanguages || src.guide?.language, 6, 40);
    putFlag(fields, 'meals.included', src.mealsIncluded ?? src.meals?.included);
    putText(fields, 'meals.type', src.mealsType || src.meals?.type, 200);
    putList(fields, 'meals.dietaryOptions', src.dietaryOptions || src.meals?.dietaryOptions, 8, 60);
  }

  if (tab === 'booking') {
    putWhole(fields, 'booking.advanceBooking', src.advanceBookingDays ?? src.advanceBooking, 0, 365);
    putText(fields, 'booking.cancellationPolicy', src.cancellationPolicy, 1200);
    putText(fields, 'booking.refundPolicy', src.refundPolicy, 1200);
    putText(fields, 'booking.terms', src.terms, 1600);
  }

  if (tab === 'seo') {
    putText(fields, 'seo.metaTitle', src.seoTitle || src.metaTitle, 120);
    putText(fields, 'seo.metaDescription', src.seoDescription || src.metaDescription, 320);
    putList(fields, 'seo.keywords', src.keywords, 12, 60);
  }

  return fields;
}

function messageText(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map((part) => (typeof part === 'string' ? part : part?.text || '')).join('');
  return String(content ?? '');
}

function tokenBudget(tab) {
  if (tab === 'itinerary') return 4500;
  if (tab === 'services' || tab === 'pricing') return 2800;
  return 2200;
}

async function invokeModel(messages, maxTokens, fallback = false) {
  const model = getChatModel({ temperature: 0.2, reasoningEffort: 'low', maxTokens, ...(fallback ? { fallback: true } : {}) });
  const res = await model.invoke(messages);
  return parseFillJson(messageText(res?.content));
}

async function askModel(messages, maxTokens) {
  try {
    return await invokeModel(messages, maxTokens);
  } catch (err) {
    const status = err?.status || err?.response?.status;
    if (status === 429 || /rate_limit/i.test(String(err?.message || ''))) return invokeModel(messages, maxTokens, true);
    if (err?.message === 'Model did not return JSON') return invokeModel(messages, maxTokens);
    throw err;
  }
}

async function loadCatalog() {
  const [countries, regions, treks, styles] = await Promise.all([
    prisma.country.findMany({ select: { id: true, name: true, slug: true } }),
    prisma.region.findMany({ select: { id: true, name: true, slug: true, countryId: true } }),
    prisma.trek.findMany({ where: { deletedAt: null }, select: { id: true, title: true, slug: true, regionId: true, countryId: true } }),
    prisma.travelStyle.findMany({ select: { slug: true, name: true } }),
  ]);
  return { countries, regions, treks, styles };
}

function compactTour(tour) {
  const content = tour.content && typeof tour.content === 'object' ? tour.content : {};
  const pricing = tour.pricing && typeof tour.pricing === 'object' ? tour.pricing : {};
  return {
    title: tour.title,
    type: tour.type,
    destination: clip(content.destination, 80) || undefined,
    subtitle: clip(content.subtitle, 80) || undefined,
    summary: clip(content.shortDescription, 220) || undefined,
    durationDays: content.durationDays,
    priceFrom: pricing.priceFrom,
    highlights: Array.isArray(content.highlights) ? content.highlights.slice(0, 4) : undefined,
  };
}

async function similarTours(title, tourId) {
  const words = norm(title)
    .split(' ')
    .filter((word) => word.length > 3 && !['tour', 'package', 'with'].includes(word))
    .slice(0, 4);
  const rows = await prisma.tour.findMany({
    where: {
      ...(tourId ? { id: { not: tourId } } : {}),
      OR: [{ title: { contains: title, mode: 'insensitive' } }, ...words.map((word) => ({ title: { contains: word, mode: 'insensitive' } }))],
    },
    take: 3,
    select: { title: true, type: true, content: true, pricing: true },
  });
  return rows.map(compactTour);
}

async function knowledgeFor(title, tab) {
  try {
    const found = await Promise.race([
      retrieve({ question: `${title} ${tab} Himalayan tour`, k: 4 }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('retrieve timeout')), 8000)),
    ]);
    return (found.chunks || []).slice(0, 4).map((chunk) => ({
      title: clip(chunk.title, 80),
      text: clip(chunk.content, 500),
    }));
  } catch (err) {
    console.warn('[tour-fill] knowledge lookup skipped:', String(err.message).slice(0, 120));
    return [];
  }
}

async function loadThisTour(tourId) {
  if (!tourId) return null;
  const tour = await prisma.tour.findFirst({
    where: { id: tourId },
    select: {
      title: true,
      type: true,
      travelStyles: true,
      content: true,
      country: { select: { name: true } },
      region: { select: { name: true } },
      trek: { select: { title: true } },
    },
  });
  if (!tour) return null;
  const content = tour.content && typeof tour.content === 'object' ? tour.content : {};
  const days = Array.isArray(content.itinerary) ? content.itinerary.map((day) => clip(day?.title, 120)).filter(Boolean) : [];
  return {
    title: tour.title,
    type: tour.type,
    country: tour.country?.name,
    region: tour.region?.name,
    trek: tour.trek?.title,
    destination: clip(content.destination, 80) || undefined,
    durationDays: content.durationDays || undefined,
    travelStyles: tour.travelStyles,
    savedDays: days.length ? days : undefined,
  };
}

function mergeDraft(first, second) {
  const out = { ...(first || {}) };
  for (const [key, value] of Object.entries(second || {})) {
    const current = out[key];
    const missing = current === undefined || current === '' || (Array.isArray(current) && current.length === 0);
    if (missing) out[key] = value;
    else if (key === 'itinerary' && Array.isArray(value) && value.length > current.length) out[key] = value;
  }
  return out;
}

function draftScore(tab, fields) {
  if (tab === 'itinerary') return (fields.highlights?.length || 0) + (fields.itinerary?.length || 0);
  return Object.keys(fields || {}).length;
}

/**
 * @returns {{ fields: object, sources: string[] }}
 */
export async function fillTourTab({ title, tab, tourId, known = {} }) {
  const catalog = await loadCatalog();
  const [similar, knowledge, thisTour] = await Promise.all([
    similarTours(title, tourId),
    knowledgeFor(title, tab),
    loadThisTour(tourId),
  ]);

  const messages = [
    {
      role: 'system',
      content: [
        'You draft English fields for one tab of a Himalayan tour listing for Yatra Himalaya.',
        'Use the catalogue, similar tours, and notes when they match this tour. Draft a practical value for every key on this tab.',
        'Stay with the tour named in the title. Do not mix in places, hotels, or prices from a different destination.',
        'If alreadyChosen.country or region is set, keep the draft inside that place.',
        'When alreadyChosen.savedDays is present, keep that day order unless a day title is empty.',
        'Keywords and other list keys must be JSON arrays of short items.',
        'Do not invent photo links, file links, official website URLs, publish status, a different tour title, or a URL slug.',
        'Prices are draft suggestions for the editor to check.',
        'Return only one JSON object with every key listed for this tab. No markdown. Use null for a value you cannot fill. Never write N/A, except difficulty may be N/A when the tour is not a walk. Keep every string on one line.',
        `Keys for this tab: ${TAB_GUIDE[tab]}.`,
      ].join(' '),
    },
    {
      role: 'user',
      content: JSON.stringify({
        title: thisTour?.title || title,
        tab,
        alreadyChosen: { ...known, ...(thisTour || {}) },
        catalogue: {
          countries: catalog.countries.map((item) => item.name),
          regions: catalog.regions.map((item) => item.name),
          treks: catalog.treks.map((item) => item.title),
          styles: catalog.styles.map((item) => item.name),
        },
        similarTours: similar,
        notes: knowledge,
      }),
    },
  ];

  let raw;
  try {
    raw = await askModel(messages, tokenBudget(tab));
  } catch (err) {
    if (err instanceof ChatbotError) throw err;
    throw err;
  }

  let fields = sanitizeTourTab(tab, raw, catalog);
  const knownDuration = thisTour?.durationDays || known.durationDays;
  const need = tab === 'itinerary' ? Math.min(Math.max(Number(knownDuration) || 0, MIN_FIELDS.itinerary), 12) : MIN_FIELDS[tab] || 3;
  if (draftScore(tab, fields) < need) {
    try {
      const again = await askModel(
        [
          ...messages,
          { role: 'assistant', content: JSON.stringify(raw) },
          { role: 'user', content: 'That draft left keys empty. Return the same JSON object again with a practical value for every key on this tab.' },
        ],
        tokenBudget(tab)
      );
      fields = mergeDraft(fields, sanitizeTourTab(tab, again, catalog));
    } catch (err) {
      if (!draftScore(tab, fields)) throw err;
    }
  }

  if (tab === 'location') {
    const place = placeFromTitle(title, catalog);
    if (place) {
      fields.regionId = place.id;
      fields.countryId = place.countryId;
    }
  }

  return {
    fields,
    sources: [...similar.map((item) => item.title), ...knowledge.map((item) => item.title)].filter(Boolean).slice(0, 5),
  };
}
