import { prisma } from '../../lib/prisma.js';
import { getChatModel } from '../chatbot/llm.js';
import { retrieve } from '../chatbot/retrieval/retriever.js';
import { parseFillJson } from '../treks/trekFill.service.js';
import { ChatbotError } from '../chatbot/errors.js';

/**
 * Draft one region-form tab from the region name.
 * Nothing is saved. The admin reviews the fields and presses Create or Update.
 */

export const REGION_FILL_TABS = [
  'basic',
  'geography',
  'access',
  'climate',
  'trekking',
  'culture',
  'nature',
  'visit',
  'content',
  'seo',
];

const ACCESS = ['easy', 'moderate', 'challenging', 'difficult'];
const ROAD = ['excellent', 'good', 'fair', 'poor', 'none'];
const DIFFICULTY = ['easy', 'moderate', 'challenging', 'strenuous'];
const SAFETY = ['safe', 'moderate', 'caution', 'high-risk'];
const SUITABILITY = ['excellent', 'good', 'fair', 'poor'];
const CROWD = ['low', 'moderate', 'high', 'very-high'];
const ACCESS_TYPES = ['Airport', 'Roadhead', 'Trailhead', 'Border crossing', 'Other'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const PRICE_TIERS = ['budget', 'midRange', 'luxury'];

const TAB_GUIDE = {
  basic: 'tags, shortDescription (one or two sentences), description (a short paragraph about this trekking region)',
  geography:
    'latitude, longitude, areaKm2, altitudeMinM, altitudeMaxM, altitudeAverageM, boundaries, terrain, ecosystems, geologicalFeatures',
  access:
    'accessibility (easy, moderate, challenging, difficult), roadAccess (excellent, good, fair, poor, none), fromCapital, fromAirport, fromRoadhead, publicTransport, accessPoints (name, type Airport/Roadhead/Trailhead/Border crossing/Other, description)',
  climate:
    'climate, bestMonths, temperatures {spring,summer,autumn,winter: {minC, maxC}}, rainfallAnnual, monsoon, dryPeriod, snowfall, snowMonths, windPatterns, seasons (name, suitability excellent/good/fair/poor, months, conditions)',
  trekking:
    'difficulty (easy, moderate, challenging, strenuous), safetyLevel (safe, moderate, caution, high-risk), trailConditions, guideRequired (true or false), guideRecommended (true or false), guideAvailability, terrainTypes, permits, risks, precautions',
  culture:
    'ethnicGroups, languages, religions, traditions, festivals, culturalSites, localCustoms, communities (name, description)',
  nature:
    'peaks, lakes, glaciers, passes, valleys, mammals, birds, endemic, endangered, nationalParks, protectedAreas, conservation, vegetation, rarePlants, medicinalPlants, treeline',
  visit:
    'trekkingActivities, climbing, culturalActivities, adventure, relaxation, attractions (name, type, description), accommodationTypes, availability, quality, budgetMin, budgetMax, midRangeMin, midRangeMax, luxuryMin, luxuryMax, communication, medical, supplies, utilities, peakSeason, shoulderSeason, lowSeason, crowdLevel (low, moderate, high, very-high)',
  content:
    'overview, history, geography, culture, wildlife, activities, highlights, tips, transportation, accommodation, dining, shopping, photography',
  seo: 'seoTitle (about 60 characters), seoDescription (about 155 characters), keywords',
};

const MIN_FIELDS = {
  basic: 2,
  geography: 5,
  access: 4,
  climate: 3,
  trekking: 4,
  culture: 4,
  nature: 5,
  visit: 5,
  content: 4,
  seo: 2,
};

const clip = (value, max) => String(value ?? '').trim().slice(0, max);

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

function decimal(value, min, max, places = 4) {
  const n = numeric(value);
  if (!Number.isFinite(n) || n < min || n > max) return undefined;
  const factor = 10 ** places;
  return Math.round(n * factor) / factor;
}

function flag(value) {
  if (value === true || value === 'true' || value === 'yes') return true;
  if (value === false || value === 'false' || value === 'no') return false;
  return undefined;
}

function choice(value, allowed) {
  const key = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-');
  return allowed.find((item) => item.toLowerCase() === key) || undefined;
}

function accessType(value) {
  const key = String(value || '')
    .trim()
    .toLowerCase();
  return ACCESS_TYPES.find((item) => item.toLowerCase() === key) || undefined;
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

function months(value) {
  const list = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/,|;/) : [];
  const out = [];
  for (const item of list) {
    const key = String(item || '')
      .trim()
      .slice(0, 3)
      .toLowerCase();
    const name = MONTHS.find((month) => month.slice(0, 3).toLowerCase() === key);
    if (name && !out.includes(name)) out.push(name);
  }
  return out;
}

function namedRows(value, keys, maxItems = 8) {
  const list = Array.isArray(value) ? value : [];
  const out = [];
  for (const row of list) {
    const next = {};
    for (const [key, max] of keys) next[key] = clip(row?.[key], max);
    if (!next[keys[0][0]]) continue;
    out.push(next);
    if (out.length >= maxItems) break;
  }
  return out;
}

function seasonRows(value) {
  const list = Array.isArray(value) ? value : [];
  const out = [];
  for (const row of list) {
    const name = clip(row?.name, 40);
    if (!name) continue;
    const next = {
      name,
      suitability: choice(row?.suitability, SUITABILITY) || 'good',
      months: months(row?.months),
      conditions: clip(row?.conditions, 400),
    };
    out.push(next);
    if (out.length >= 6) break;
  }
  return out;
}

/** Keep only fields this tab owns, in the shape the region form stores. */
export function sanitizeRegionTab(tab, raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fields = {};

  if (tab === 'basic') {
    putList(fields, 'tags', src.tags, 10, 40);
    putText(fields, 'shortDescription', src.shortDescription, 300);
    putText(fields, 'description', src.description, 1600);
  }

  if (tab === 'geography') {
    const lat = decimal(src.latitude ?? src.lat, -90, 90);
    const lng = decimal(src.longitude ?? src.lng, -180, 180);
    if (lat !== undefined) fields['coordinates.lat'] = lat;
    if (lng !== undefined) fields['coordinates.lng'] = lng;
    putWhole(fields, 'area', src.areaKm2 ?? src.area, 1, 2000000);
    putWhole(fields, 'altitude.min', src.altitudeMinM ?? src.lowestAltitudeM, -500, 9000);
    putWhole(fields, 'altitude.max', src.altitudeMaxM ?? src.highestAltitudeM, -500, 9000);
    putWhole(fields, 'altitude.average', src.altitudeAverageM ?? src.averageAltitudeM, -500, 9000);
    putList(fields, 'boundaries', src.boundaries, 8, 80);
    putList(fields, 'topography.terrain', src.terrain, 8);
    putList(fields, 'topography.ecosystems', src.ecosystems, 8);
    putList(fields, 'topography.geologicalFeatures', src.geologicalFeatures, 8);
  }

  if (tab === 'access') {
    const accessibility = choice(src.accessibility, ACCESS);
    const roadAccess = choice(src.roadAccess, ROAD);
    if (accessibility) fields.accessibility = accessibility;
    if (roadAccess) fields.roadAccess = roadAccess;
    putText(fields, 'travelTime.fromCapital', src.fromCapital, 160);
    putText(fields, 'travelTime.fromAirport', src.fromAirport, 160);
    putText(fields, 'travelTime.fromRoadhead', src.fromRoadhead, 160);
    putList(fields, 'publicTransport', src.publicTransport, 8);
    const points = [];
    for (const row of Array.isArray(src.accessPoints) ? src.accessPoints : []) {
      const name = clip(row?.name, 80);
      if (!name) continue;
      points.push({
        name,
        type: accessType(row?.type) || 'Other',
        description: clip(row?.description, 280),
      });
      if (points.length >= 8) break;
    }
    if (points.length) fields.accessPoints = points;
  }

  if (tab === 'climate') {
    putText(fields, 'climate', src.climate, 800);
    const best = months(src.bestMonths);
    if (best.length) fields.bestMonths = best;
    const temps = src.temperatures && typeof src.temperatures === 'object' ? src.temperatures : src;
    for (const season of SEASONS) {
      const row = temps?.[season] && typeof temps[season] === 'object' ? temps[season] : {};
      putWhole(fields, `weather.temperature.${season}.min`, row.minC ?? row.min ?? src[`${season}MinC`], -60, 60);
      putWhole(fields, `weather.temperature.${season}.max`, row.maxC ?? row.max ?? src[`${season}MaxC`], -60, 60);
    }
    putText(fields, 'weather.rainfall.annual', src.rainfallAnnual, 80);
    putText(fields, 'weather.rainfall.monsoon', src.monsoon, 160);
    putText(fields, 'weather.rainfall.dryPeriod', src.dryPeriod, 160);
    putText(fields, 'weather.snowfall.amount', src.snowfall, 160);
    const snow = months(src.snowMonths);
    if (snow.length) fields['weather.snowfall.months'] = snow;
    putText(fields, 'weather.windPatterns', src.windPatterns, 400);
    const seasons = seasonRows(src.seasons);
    if (seasons.length) fields.seasons = seasons;
  }

  if (tab === 'trekking') {
    const difficulty = choice(src.difficulty, DIFFICULTY);
    const safety = choice(src.safetyLevel || src.level, SAFETY);
    if (difficulty) fields['trekking.difficulty'] = difficulty;
    if (safety) fields['trekking.safety.level'] = safety;
    putText(fields, 'trekking.trailConditions', src.trailConditions, 800);
    putFlag(fields, 'trekking.guides.required', src.guideRequired);
    putFlag(fields, 'trekking.guides.recommended', src.guideRecommended);
    putText(fields, 'trekking.guides.availability', src.guideAvailability, 200);
    putList(fields, 'trekking.terrainTypes', src.terrainTypes, 8);
    putList(fields, 'trekking.permits', src.permits, 8);
    putList(fields, 'trekking.safety.risks', src.risks, 8);
    putList(fields, 'trekking.safety.precautions', src.precautions, 8);
  }

  if (tab === 'culture') {
    putList(fields, 'culture.ethnicGroups', src.ethnicGroups, 10);
    putList(fields, 'culture.languages', src.languages, 8);
    putList(fields, 'culture.religions', src.religions, 8);
    putList(fields, 'culture.traditions', src.traditions, 8);
    putList(fields, 'culture.festivals', src.festivals, 8);
    putList(fields, 'culture.culturalSites', src.culturalSites, 8);
    putList(fields, 'culture.localCustoms', src.localCustoms, 8);
    const communities = namedRows(src.communities, [
      ['name', 80],
      ['description', 400],
    ]);
    if (communities.length) fields.communities = communities;
  }

  if (tab === 'nature') {
    putList(fields, 'naturalFeatures.peaks', src.peaks, 8);
    putList(fields, 'naturalFeatures.lakes', src.lakes, 8);
    putList(fields, 'naturalFeatures.glaciers', src.glaciers, 8);
    putList(fields, 'naturalFeatures.passes', src.passes, 8);
    putList(fields, 'naturalFeatures.valleys', src.valleys, 8);
    putList(fields, 'wildlife.mammals', src.mammals, 8);
    putList(fields, 'wildlife.birds', src.birds, 8);
    putList(fields, 'wildlife.endemic', src.endemic, 8);
    putList(fields, 'wildlife.endangered', src.endangered, 8);
    putList(fields, 'wildlife.nationalParks', src.nationalParks, 8);
    putList(fields, 'wildlife.protectedAreas', src.protectedAreas, 8);
    putText(fields, 'wildlife.conservation', src.conservation, 800);
    putList(fields, 'flora.vegetation', src.vegetation, 8);
    putList(fields, 'flora.rarePlants', src.rarePlants, 8);
    putList(fields, 'flora.medicinalPlants', src.medicinalPlants, 8);
    putText(fields, 'flora.treeline', src.treeline, 80);
  }

  if (tab === 'visit') {
    putList(fields, 'activities.trekking', src.trekkingActivities || src.trekking, 8);
    putList(fields, 'activities.climbing', src.climbing, 8);
    putList(fields, 'activities.cultural', src.culturalActivities || src.cultural, 8);
    putList(fields, 'activities.adventure', src.adventure, 8);
    putList(fields, 'activities.relaxation', src.relaxation, 8);
    const attractions = namedRows(src.attractions, [
      ['name', 80],
      ['type', 60],
      ['description', 400],
    ]);
    if (attractions.length) fields.attractions = attractions;
    putList(fields, 'accommodation.types', src.accommodationTypes, 8);
    putText(fields, 'accommodation.availability', src.availability, 160);
    putText(fields, 'accommodation.quality', src.quality, 160);
    for (const tier of PRICE_TIERS) {
      putWhole(fields, `accommodation.priceRange.${tier}.min`, src[`${tier}Min`] ?? src.priceRange?.[tier]?.min, 0, 2000);
      putWhole(fields, `accommodation.priceRange.${tier}.max`, src[`${tier}Max`] ?? src.priceRange?.[tier]?.max, 0, 2000);
    }
    putList(fields, 'facilities.communication', src.communication, 8);
    putList(fields, 'facilities.medical', src.medical, 8);
    putList(fields, 'facilities.supplies', src.supplies, 8);
    putList(fields, 'facilities.utilities', src.utilities, 8);
    putText(fields, 'touristFlow.peakSeason', src.peakSeason, 80);
    putText(fields, 'touristFlow.shoulderSeason', src.shoulderSeason, 80);
    putText(fields, 'touristFlow.lowSeason', src.lowSeason, 80);
    const crowd = choice(src.crowdLevel, CROWD);
    if (crowd) fields['touristFlow.crowdLevel'] = crowd;
  }

  if (tab === 'content') {
    putText(fields, 'content.overview', src.overview, 2000);
    putText(fields, 'content.history', src.history, 1600);
    putText(fields, 'content.geography', src.geography, 1600);
    putText(fields, 'content.culture', src.culture, 1600);
    putText(fields, 'content.wildlife', src.wildlife, 1600);
    putText(fields, 'content.activities', src.activities, 1600);
    putList(fields, 'content.highlights', src.highlights, 8, 140);
    putList(fields, 'content.tips', src.tips, 8, 180);
    putText(fields, 'content.transportation', src.transportation, 1200);
    putText(fields, 'content.accommodation', src.accommodation, 1200);
    putText(fields, 'content.dining', src.dining, 1200);
    putText(fields, 'content.shopping', src.shopping, 800);
    putText(fields, 'content.photography', src.photography, 800);
  }

  if (tab === 'seo') {
    putText(fields, 'meta.seoTitle', src.seoTitle, 120);
    putText(fields, 'meta.seoDescription', src.seoDescription, 320);
    const keywords = strings(typeof src.keywords === 'string' ? src.keywords.split(',') : src.keywords, 12, 60);
    if (keywords.length) fields['meta.keywords'] = keywords;
  }

  return fields;
}

function messageText(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map((part) => (typeof part === 'string' ? part : part?.text || '')).join('');
  return String(content ?? '');
}

function tokenBudget(tab) {
  if (tab === 'content' || tab === 'nature' || tab === 'visit' || tab === 'climate') return 3600;
  return 2400;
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

async function knowledgeFor(name, tab, country) {
  try {
    const found = await Promise.race([
      retrieve({ question: `${name} ${country || ''} ${tab} trekking region`, k: 4 }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('retrieve timeout')), 8000)),
    ]);
    return (found.chunks || []).slice(0, 4).map((chunk) => ({
      title: clip(chunk.title, 80),
      text: clip(chunk.content, 500),
    }));
  } catch (err) {
    console.warn('[region-fill] knowledge lookup skipped:', String(err.message).slice(0, 120));
    return [];
  }
}

async function loadRegion(regionId) {
  if (!regionId) return null;
  const region = await prisma.region.findFirst({
    where: { id: regionId },
    select: {
      name: true,
      content: true,
      country: { select: { name: true } },
    },
  });
  if (!region) return null;
  const content = region.content && typeof region.content === 'object' ? region.content : {};
  const details = content.details && typeof content.details === 'object' ? content.details : {};
  return {
    name: region.name,
    country: region.country?.name,
    shortDescription: clip(content.shortDescription, 180) || undefined,
    altitude: details.altitude || content.altitude || undefined,
  };
}

function mergeDraft(first, second) {
  const out = { ...(first || {}) };
  for (const [key, value] of Object.entries(second || {})) {
    const current = out[key];
    const missing = current === undefined || current === '' || (Array.isArray(current) && current.length === 0);
    if (missing) out[key] = value;
  }
  return out;
}

/**
 * @returns {{ fields: object, sources: string[] }}
 */
export async function fillRegionTab({ name, tab, regionId, known = {} }) {
  const saved = await loadRegion(regionId);
  const country = saved?.country || known.country || '';
  const knowledge = await knowledgeFor(saved?.name || name, tab, country);
  const messages = [
    {
      role: 'system',
      content: [
        'You draft English fields for one tab of a trekking-region profile for Yatra Himalaya, a Himalayan trekking company.',
        'Use the notes when they match this region. Draft practical values for the keys on this tab.',
        'Stay with the region named by the editor. If a country is given, keep the draft inside that country.',
        'Do not describe a different region. Do not borrow towns, passes, or access points from a neighbouring region.',
        'Do not invent photo links, file links, video links, panorama links, official website URLs, publish status, a different region name, or a country choice.',
        'Permit names, prices, and travel times are draft suggestions for the editor to check.',
        'Return list keys as JSON arrays of short items. Do not join a list into one comma-separated sentence.',
        'For geography, altitudeMaxM is the highest summit in the region, not a pass. Coordinates are a point inside the region.',
        'Return only one JSON object. No markdown. Use null for a value you cannot fill. Never write N/A. Keep every string on one line.',
        `Keys for this tab: ${TAB_GUIDE[tab]}.`,
      ].join(' '),
    },
    {
      role: 'user',
      content: JSON.stringify({
        name: saved?.name || name,
        country: country || undefined,
        tab,
        alreadySaved: saved || {},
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

  let fields = sanitizeRegionTab(tab, raw);
  if (Object.keys(fields).length < (MIN_FIELDS[tab] || 3)) {
    try {
      const again = await askModel(
        [
          ...messages,
          { role: 'assistant', content: JSON.stringify(raw) },
          { role: 'user', content: 'That draft left keys empty. Return the same JSON object again with a practical value for every key on this tab.' },
        ],
        tokenBudget(tab)
      );
      fields = mergeDraft(fields, sanitizeRegionTab(tab, again));
    } catch (err) {
      if (!Object.keys(fields).length) throw err;
    }
  }

  return {
    fields,
    sources: knowledge.map((item) => item.title).filter(Boolean).slice(0, 5),
  };
}
