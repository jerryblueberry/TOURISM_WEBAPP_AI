import { prisma } from '../../lib/prisma.js';
import { getChatModel } from '../chatbot/llm.js';
import { retrieve } from '../chatbot/retrieval/retriever.js';
import { parseFillJson } from '../treks/trekFill.service.js';
import { ChatbotError } from '../chatbot/errors.js';

/**
 * Draft one country-form tab from the country name.
 * Nothing is saved. The admin reviews the fields and presses Save or Update.
 */

export const COUNTRY_FILL_TABS = [
  'basic',
  'geographic',
  'travel',
  'climate',
  'culture',
  'safety',
  'trekking',
  'content',
  'seo',
];

const CONTINENTS = ['Asia', 'Europe', 'North America', 'South America', 'Africa', 'Oceania', 'Antarctica'];
const SAFETY = ['very-safe', 'safe', 'moderate', 'caution', 'high-risk'];
const DIFFICULTY = ['beginner', 'intermediate', 'advanced', 'expert'];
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

const TAB_GUIDE = {
  basic: 'code (ISO 3166-1 alpha-3), flag (one flag emoji), shortDescription (one or two sentences), description (a short paragraph about the country for travellers)',
  geographic:
    'capital, continent, areaKm2, population, latitude, longitude, highestPeak, highestElevationM, lowestPoint, lowestElevationM, borders (neighbouring country names)',
  travel:
    'currency, currencySymbol, timezone, callingCode, internetTLD, drivingSide (left or right), languages, officialLanguages, visaRequired (true or false), visaTypes (type, duration, cost), vaccinations',
  climate: 'climate, bestMonths, seasons (name, months, rainfall, ideal true or false, minTempC, maxTempC, description)',
  culture:
    'religion, ethnicGroups, cuisine, popularDishes, traditions, festivals (name, date, significance), etiquette, dressCode',
  safety: 'safetyLevel (very-safe, safe, moderate, caution, high-risk), medicalFacilities, concerns, healthRisks, emergencyNumbers (service, number)',
  trekking:
    'difficulty (beginner, intermediate, advanced, expert), guideRequired (true or false), guideRecommended (true or false), insuranceRequired (true or false), insuranceRecommended (true or false), guideCertification, permits (name, cost, duration), essentialEquipment, recommendedEquipment, rentableEquipment',
  content:
    'overview, history, geography, wildlife, adventure, travelTips, highlights, attractions (name, type, location, description), faqs (question, answer, category)',
  seo: 'seoTitle (about 60 characters), seoDescription (about 155 characters), keywords, tags',
};

const MIN_FIELDS = {
  basic: 3,
  geographic: 6,
  travel: 6,
  climate: 2,
  culture: 5,
  safety: 4,
  trekking: 5,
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

function strings(value, maxItems = 8, maxLen = 160) {
  const list = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(/\n|;/)
      : [];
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

function seasonRows(value) {
  const list = Array.isArray(value) ? value : [];
  const out = [];
  for (const row of list) {
    const name = clip(row?.name, 40);
    if (!name) continue;
    const min = whole(row?.minTempC ?? row?.temperature?.min, -60, 60);
    const max = whole(row?.maxTempC ?? row?.temperature?.max, -60, 60);
    out.push({
      name,
      months: clip(row?.months, 80),
      rainfall: clip(row?.rainfall, 80),
      ideal: flag(row?.ideal) === true,
      temperature: { min: min ?? '', max: max ?? '' },
      description: clip(row?.description, 400),
    });
    if (out.length >= 6) break;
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

/** Keep only fields this tab owns, in the shape the country form stores. */
export function sanitizeCountryTab(tab, raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fields = {};

  if (tab === 'basic') {
    const code = clip(src.code, 3).toUpperCase();
    if (/^[A-Z]{3}$/.test(code)) fields.code = code;
    const emoji = clip(src.flag, 8);
    if (emoji && !/^https?:/i.test(emoji)) fields.flag = emoji;
    putText(fields, 'shortDescription', src.shortDescription, 280);
    putText(fields, 'description', src.description, 1200);
  }

  if (tab === 'geographic') {
    putText(fields, 'capital', src.capital, 80);
    const continent = CONTINENTS.find((item) => item.toLowerCase() === String(src.continent || '').trim().toLowerCase());
    if (continent) fields.continent = continent;
    const area = whole(src.areaKm2 ?? src.area, 1, 20000000);
    const population = whole(src.population, 1, 2000000000);
    const lat = decimal(src.latitude ?? src.lat, -90, 90);
    const lng = decimal(src.longitude ?? src.lng, -180, 180);
    if (area !== undefined) fields.area = area;
    if (population !== undefined) fields.population = population;
    if (lat !== undefined) fields['coordinates.lat'] = lat;
    if (lng !== undefined) fields['coordinates.lng'] = lng;
    putText(fields, 'topography.highestPeak', src.highestPeak, 80);
    putText(fields, 'topography.lowestPoint', src.lowestPoint, 80);
    const high = whole(src.highestElevationM ?? src.highestElevation, -500, 9000);
    const low = whole(src.lowestElevationM ?? src.lowestElevation, -500, 9000);
    if (high !== undefined) fields['topography.highestElevation'] = high;
    if (low !== undefined) fields['topography.lowestElevation'] = low;
    putList(fields, 'borders', src.borders, 12, 60);
  }

  if (tab === 'travel') {
    putText(fields, 'currency', src.currency, 60);
    putText(fields, 'currencySymbol', src.currencySymbol, 8);
    putText(fields, 'timezone', src.timezone, 40);
    putText(fields, 'callingCode', src.callingCode, 12);
    const tld = clip(src.internetTLD || src.tld, 12);
    if (tld) fields.internetTLD = tld.startsWith('.') ? tld : `.${tld}`;
    const side = choice(src.drivingSide, ['left', 'right']);
    if (side) fields.drivingSide = side;
    putList(fields, 'language', src.languages || src.language, 8, 40);
    putList(fields, 'officialLanguages', src.officialLanguages, 6, 40);
    putFlag(fields, 'visaRequired', src.visaRequired);
    const visas = namedRows(src.visaTypes, [
      ['type', 60],
      ['duration', 40],
      ['cost', 40],
    ]);
    if (visas.length) fields.visaTypes = visas;
    putList(fields, 'vaccinations', src.vaccinations, 8, 80);
  }

  if (tab === 'climate') {
    putText(fields, 'climate', src.climate, 800);
    const best = months(src.bestMonths);
    if (best.length) fields.bestMonths = best;
    const seasons = seasonRows(src.seasons);
    if (seasons.length) fields.seasons = seasons;
  }

  if (tab === 'culture') {
    putList(fields, 'religion', src.religion || src.religions);
    putList(fields, 'ethnicGroups', src.ethnicGroups, 10);
    putText(fields, 'culture.food.cuisine', src.cuisine, 80);
    putList(fields, 'culture.food.popularDishes', src.popularDishes);
    putList(fields, 'culture.traditions', src.traditions);
    const festivals = namedRows(src.festivals, [
      ['name', 80],
      ['date', 60],
      ['significance', 280],
    ]);
    if (festivals.length) fields['culture.festivals'] = festivals;
    putList(fields, 'culture.etiquette', src.etiquette);
    putText(fields, 'culture.dressCode', src.dressCode, 240);
  }

  if (tab === 'safety') {
    const level = choice(src.safetyLevel || src.level, SAFETY);
    if (level) fields['safety.level'] = level;
    putText(fields, 'safety.medicalFacilities', src.medicalFacilities, 800);
    putList(fields, 'safety.concerns', src.concerns);
    putList(fields, 'safety.healthRisks', src.healthRisks);
    const numbers = namedRows(src.emergencyNumbers, [
      ['service', 40],
      ['number', 24],
    ]);
    if (numbers.length) fields['safety.emergencyNumbers'] = numbers;
  }

  if (tab === 'trekking') {
    const difficulty = choice(src.difficulty, DIFFICULTY);
    if (difficulty) fields['trekking.difficulty'] = difficulty;
    putFlag(fields, 'trekking.guides.required', src.guideRequired);
    putFlag(fields, 'trekking.guides.recommended', src.guideRecommended);
    putFlag(fields, 'trekking.insurance.required', src.insuranceRequired);
    putFlag(fields, 'trekking.insurance.recommended', src.insuranceRecommended);
    putText(fields, 'trekking.guides.certification', src.guideCertification, 160);
    const permits = namedRows(src.permits, [
      ['name', 80],
      ['cost', 40],
      ['duration', 40],
    ]);
    if (permits.length) fields['trekking.permits'] = permits;
    putList(fields, 'trekking.equipment.essential', src.essentialEquipment, 10);
    putList(fields, 'trekking.equipment.recommended', src.recommendedEquipment, 10);
    putList(fields, 'trekking.equipment.available', src.rentableEquipment || src.availableEquipment, 10);
  }

  if (tab === 'content') {
    putText(fields, 'content.overview', src.overview, 2000);
    putText(fields, 'content.history', src.history, 1600);
    putText(fields, 'content.geography', src.geography, 1600);
    putText(fields, 'content.wildlife', src.wildlife, 1600);
    putText(fields, 'content.adventure', src.adventure, 1600);
    putText(fields, 'content.travelTips', src.travelTips, 1600);
    putList(fields, 'content.highlights', src.highlights, 8, 140);
    const attractions = namedRows(src.attractions, [
      ['name', 80],
      ['type', 60],
      ['location', 80],
      ['description', 400],
    ]);
    if (attractions.length) fields['content.attractions'] = attractions;
    const faqs = [];
    for (const row of Array.isArray(src.faqs) ? src.faqs : []) {
      const question = clip(row?.question, 160);
      const answer = clip(row?.answer, 600);
      if (!question || !answer) continue;
      faqs.push({ question, answer, category: clip(row?.category, 40) });
      if (faqs.length >= 6) break;
    }
    if (faqs.length) fields['content.faqs'] = faqs;
  }

  if (tab === 'seo') {
    putText(fields, 'meta.seoTitle', src.seoTitle, 120);
    putText(fields, 'meta.seoDescription', src.seoDescription, 320);
    const keywords = strings(typeof src.keywords === 'string' ? src.keywords.split(',') : src.keywords, 12, 60);
    if (keywords.length) fields['meta.keywords'] = keywords;
    putList(fields, 'tags', src.tags, 10, 40);
  }

  return fields;
}

function messageText(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map((part) => (typeof part === 'string' ? part : part?.text || '')).join('');
  return String(content ?? '');
}

function tokenBudget(tab) {
  if (tab === 'content' || tab === 'culture' || tab === 'climate') return 3200;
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

async function knowledgeFor(name, tab) {
  try {
    const found = await Promise.race([
      retrieve({ question: `${name} ${tab} travel country`, k: 4 }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('retrieve timeout')), 8000)),
    ]);
    return (found.chunks || []).slice(0, 4).map((chunk) => ({
      title: clip(chunk.title, 80),
      text: clip(chunk.content, 500),
    }));
  } catch (err) {
    console.warn('[country-fill] knowledge lookup skipped:', String(err.message).slice(0, 120));
    return [];
  }
}

async function loadCountry(countryId) {
  if (!countryId) return null;
  const country = await prisma.country.findFirst({
    where: { id: countryId },
    select: { name: true, code: true, content: true },
  });
  if (!country) return null;
  const content = country.content && typeof country.content === 'object' ? country.content : {};
  return {
    name: country.name,
    code: country.code,
    capital: clip(content.details?.capital || content.capital, 80) || undefined,
    continent: clip(content.details?.continent || content.continent, 40) || undefined,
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
export async function fillCountryTab({ name, tab, countryId }) {
  const [knowledge, saved] = await Promise.all([knowledgeFor(name, tab), loadCountry(countryId)]);
  const messages = [
    {
      role: 'system',
      content: [
        'You draft English fields for one tab of a country profile for Yatra Himalaya, a Himalayan trekking company.',
        'Use the notes when they match this country. Draft practical values for the keys on this tab.',
        'Stay with the country named by the editor. Do not describe a different country.',
        'Do not invent photo links, file links, video links, official website URLs, publish status, or a different country name.',
        'Visa costs, permit costs, and emergency numbers are draft suggestions for the editor to check.',
        'Return only one JSON object. No markdown. Use null for a value you cannot fill. Never write N/A. Keep every string on one line.',
        `Keys for this tab: ${TAB_GUIDE[tab]}.`,
      ].join(' '),
    },
    {
      role: 'user',
      content: JSON.stringify({
        name: saved?.name || name,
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

  let fields = sanitizeCountryTab(tab, raw);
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
      fields = mergeDraft(fields, sanitizeCountryTab(tab, again));
    } catch (err) {
      if (!Object.keys(fields).length) throw err;
    }
  }

  return {
    fields,
    sources: knowledge.map((item) => item.title).filter(Boolean).slice(0, 5),
  };
}
