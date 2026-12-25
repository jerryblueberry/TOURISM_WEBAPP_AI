import { prisma } from '../../lib/prisma.js';
import { getChatModel } from '../chatbot/llm.js';
import { retrieve } from '../chatbot/retrieval/retriever.js';
import { parseModelJson } from '../translate/translate.service.js';
import { ChatbotError } from '../chatbot/errors.js';

/**
 * Draft one trek-form tab from the trek title.
 * Nothing is saved. The admin reviews the fields and presses Create or Update.
 */

export const FILL_TABS = [
  'basic',
  'facts',
  'pricing',
  'content',
  'seo',
  'profile',
  'seasons',
  'stay',
  'transport',
  'health',
  'gear',
  'culture',
  'booking',
  'days',
];

const DIFFICULTIES = new Set(['EASY', 'MODERATE', 'CHALLENGING', 'STRENUOUS', 'EXTREME']);
const CURRENCIES = new Set(['USD', 'EUR', 'GBP', 'NPR']);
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
  basic:
    'countryName, regionName, difficulty, subtitle, shortDescription (one or two sentences), overview (at least 80 words, different from shortDescription), travelStyles (style names from the catalogue)',
  facts: 'durationDays, maxAltitudeM, altitudeGainM, groupSizeMin, groupSizeMax, bestMonths, startPoint, endPoint, trailCondition',
  pricing: 'priceFrom, pricePrivate, currency, priceIncludes, priceExcludes, priceNotes, cancellationPolicy',
  content: 'highlights, challenges, rewards, faq (question and answer)',
  seo: 'seoTitle (about 60 characters), seoDescription (about 155 characters), keywords',
  profile:
    'category (trekking, climbing, expedition, cultural, wildlife, adventure), lodgingStyle (teahouse, camping, lodge, hybrid), fitnessLevel (low, moderate, high, very-high), technicalGrade, routeType (circular, linear, point-to-point), totalDistanceKm, walkingHoursPerDay, restDays, acclimatizationDays, startingAltitudeM, averageAltitudeM, minimumAge, maximumAge',
  seasons: 'weatherConditions, bestSeason, availableMonths, peakSeason, offSeason',
  stay: 'accommodationStandard (basic, standard, comfortable, luxury), roomSharing (private, twin, shared, dormitory), accommodationTypes, facilities, mealsIncluded, cuisine, dietaryOptions, drinkingWater, alcoholPolicy',
  transport:
    'pickUpPoint, dropOffPoint, travelTime, transportIncluded (a short list of what transport is included), vehicleTypes, guideIncluded (true or false), porterIncluded (true or false), guideRatio, porterRatio, guideQualifications, guideLanguages',
  health:
    'vaccinationsRequired, vaccinationsRecommended, medicalChecks, altitudeSickness, emergencyEvacuation, riskLevel (low, moderate, high, extreme), hazards, safetyMeasures, emergencyProcedures, communicationDevices, insuranceRequired (true or false), insuranceRecommended (true or false), minimumCoverage, insuranceAdvice',
  gear: 'equipmentProvided, equipmentRequired, equipmentRecommended, equipmentRentable, preparationTips, trainingAdvice, whatToExpect, photography, responsibleTravel',
  culture: 'communities, languages, traditions, etiquette, culturalSites, ecosystems, wildlife, flora, conservation, leaveNoTrace',
  booking: 'permits (name, cost, issuer, validity, requirements), bookAtLeast, customizable (true or false), privateGroups (true or false)',
  days: 'days: one object per day with title, altitudeM, distanceKm, accommodation, meals, description. Match the saved duration when it is known. Each title names the place reached or the walk, such as Drive to Syabrubesi. Do not title a day only Day 1. The last day ends at the finish or the drive back.',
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

function decimal(value, min, max) {
  const n = numeric(value);
  if (!Number.isFinite(n) || n < min || n > max) return undefined;
  return Math.round(n * 10) / 10;
}

function flag(value) {
  if (value === true || value === 'true' || value === 'yes') return true;
  if (value === false || value === 'false' || value === 'no') return false;
  return undefined;
}

function choice(value, allowed, aliases = {}) {
  const key = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-');
  if (allowed.includes(key)) return key;
  return aliases[key] || undefined;
}

function putText(fields, path, value, max) {
  const text = clip(value, max);
  if (text) fields[path] = text;
}

function putList(fields, path, value, maxItems = 8, maxLen = 160) {
  const list = strings(value, { maxItems, maxLen });
  if (list.length) fields[path] = list;
}

function putFlag(fields, path, value) {
  const next = flag(value);
  if (next !== undefined) fields[path] = next;
}

function strings(value, { maxItems, maxLen, splitComma = false }) {
  const list = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(splitComma ? /\n|;|,/ : /\n|;/)
      : [];
  const out = [];
  for (const item of list) {
    const text = clip(item, maxLen);
    if (text && !out.includes(text)) out.push(text);
    if (out.length >= maxItems) break;
  }
  return out;
}

function months(value) {
  const list = Array.isArray(value) ? value : [];
  const out = [];
  for (const item of list) {
    let name = null;
    if (typeof item === 'number' || /^\d{1,2}$/.test(String(item).trim())) name = MONTHS[Number(item) - 1] || null;
    else {
      const key = String(item || '')
        .trim()
        .slice(0, 3)
        .toLowerCase();
      name = MONTHS.find((month) => month.slice(0, 3).toLowerCase() === key) || null;
    }
    if (name && !out.includes(name)) out.push(name);
  }
  return out;
}

/** If the title names exactly one region, that place wins over a conflicting model guess. */
export function placeFromTitle(title, catalog) {
  const key = norm(title);
  const hits = catalog.regions.filter((region) =>
    norm(region.name)
      .split(' ')
      .filter((word) => word.length > 3 && word !== 'region' && word !== 'valley')
      .some((word) => key.includes(word))
  );
  return hits.length === 1 ? hits[0] : null;
}

function matchName(list, name) {
  const key = norm(name);
  if (!key) return null;
  const exact = list.find((item) => norm(item.name) === key || norm(item.slug) === key);
  if (exact) return exact;
  const partial = list.filter((item) => norm(item.name).includes(key) || key.includes(norm(item.name)));
  return partial.length === 1 ? partial[0] : null;
}

function faqRows(value) {
  const list = Array.isArray(value) ? value : [];
  const out = [];
  for (const row of list) {
    const question = clip(row?.question, 180);
    const answer = clip(row?.answer, 600);
    if (question && answer) out.push({ question, answer });
    if (out.length >= 6) break;
  }
  return out;
}

function permitRows(value) {
  const list = Array.isArray(value) ? value : [];
  const out = [];
  for (const row of list) {
    const name = clip(row?.name, 120);
    if (!name) continue;
    out.push({
      name,
      cost: clip(row?.cost, 80),
      issuer: clip(row?.issuer || row?.issuedBy, 120),
      validityPeriod: clip(row?.validityPeriod || row?.validity, 80),
      requirements: strings(row?.requirements, { maxItems: 6, maxLen: 160 }),
    });
    if (out.length >= 8) break;
  }
  return out;
}

function dayRows(value) {
  const list = Array.isArray(value) ? value : [];
  const out = [];
  for (const row of list) {
    const title = clip(row?.title, 160);
    if (!title) continue;
    const altitude = whole(row?.altitudeM ?? row?.altitude, 0, 9000);
    const distanceKm = decimal(row?.distanceKm, 0, 1000);
    out.push({
      title,
      altitude: altitude ?? '',
      distanceKm: distanceKm ?? '',
      accommodation: clip(row?.accommodation, 80),
      meals: clip(row?.meals, 80),
      description: clip(row?.description, 1200),
    });
    if (out.length >= 60) break;
  }
  return out;
}

/** Keep only fields this tab owns, in the shape the trek form stores. */
export function sanitizeTab(tab, raw, catalog) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const fields = {};

  if (tab === 'basic') {
    const country = matchName(catalog.countries, src.countryName || src.country);
    if (country) fields.countryId = country.id;
    const regions = country ? catalog.regions.filter((region) => region.countryId === country.id) : catalog.regions;
    const region = matchName(regions, src.regionName || src.region);
    if (region) {
      fields.regionId = region.id;
      if (!fields.countryId) fields.countryId = region.countryId;
    }
    const difficulty = String(src.difficulty || '')
      .trim()
      .toUpperCase();
    if (DIFFICULTIES.has(difficulty)) fields.difficulty = difficulty;
    if (clip(src.subtitle, 160)) fields.subtitle = clip(src.subtitle, 160);
    if (clip(src.shortDescription, 600)) fields.shortDescription = clip(src.shortDescription, 600);
    if (clip(src.overview, 4000)) fields.overview = clip(src.overview, 4000);
    const styles = strings(src.travelStyles, { maxItems: 6, maxLen: 80 })
      .map((name) => matchName(catalog.styles, name)?.slug)
      .filter(Boolean);
    if (styles.length) fields.travelStyles = [...new Set(styles)];
  }

  if (tab === 'facts') {
    const durationDays = whole(src.durationDays, 1, 365);
    const maxAltitudeM = whole(src.maxAltitudeM, 0, 9000);
    const altitudeGainM = whole(src.altitudeGainM, 0, 15000);
    const groupSizeMin = whole(src.groupSizeMin, 1, 500);
    const groupSizeMax = whole(src.groupSizeMax, 1, 500);
    if (durationDays !== undefined) fields.durationDays = durationDays;
    if (maxAltitudeM !== undefined) fields.maxAltitudeM = maxAltitudeM;
    if (altitudeGainM !== undefined) fields.altitudeGainM = altitudeGainM;
    if (groupSizeMin !== undefined) fields.groupSizeMin = groupSizeMin;
    if (groupSizeMax !== undefined && (groupSizeMin === undefined || groupSizeMax >= groupSizeMin)) fields.groupSizeMax = groupSizeMax;
    const bestMonths = months(src.bestMonths);
    if (bestMonths.length) fields.bestMonths = bestMonths;
    if (clip(src.startPoint, 80)) fields.startPoint = clip(src.startPoint, 80);
    if (clip(src.endPoint, 80)) fields.endPoint = clip(src.endPoint, 80);
    if (clip(src.trailCondition, 800)) fields.trailCondition = clip(src.trailCondition, 800);
  }

  if (tab === 'pricing') {
    const priceFrom = money(src.priceFrom);
    const pricePrivate = money(src.pricePrivate);
    const currency = String(src.currency || '')
      .trim()
      .toUpperCase();
    if (priceFrom !== undefined) fields.priceFrom = priceFrom;
    if (pricePrivate !== undefined) fields.pricePrivate = pricePrivate;
    if (CURRENCIES.has(currency)) fields.currency = currency;
    const includes = strings(src.priceIncludes, { maxItems: 10, maxLen: 160 });
    const excludes = strings(src.priceExcludes, { maxItems: 10, maxLen: 160 });
    if (includes.length) fields['pricing.priceIncludes'] = includes;
    if (excludes.length) fields['pricing.priceExcludes'] = excludes;
    if (clip(src.priceNotes, 800)) fields['pricing.priceNotes'] = clip(src.priceNotes, 800);
    if (clip(src.cancellationPolicy, 800)) fields['pricing.cancellationPolicy'] = clip(src.cancellationPolicy, 800);
  }

  if (tab === 'content') {
    const highlights = strings(src.highlights, { maxItems: 8, maxLen: 160 });
    const challenges = strings(src.challenges, { maxItems: 6, maxLen: 160 });
    const rewards = strings(src.rewards, { maxItems: 6, maxLen: 160 });
    const faq = faqRows(src.faq);
    if (highlights.length) fields['content.highlights'] = highlights;
    if (challenges.length) fields['content.challenges'] = challenges;
    if (rewards.length) fields['content.rewards'] = rewards;
    if (faq.length) fields['content.faq'] = faq;
  }

  if (tab === 'seo') {
    if (clip(src.seoTitle, 120)) fields['meta.seoTitle'] = clip(src.seoTitle, 120);
    if (clip(src.seoDescription, 320)) fields['meta.seoDescription'] = clip(src.seoDescription, 320);
    const keywords = strings(src.keywords, { maxItems: 12, maxLen: 60, splitComma: true });
    if (keywords.length) fields['meta.keywords'] = keywords;
  }

  if (tab === 'profile') {
    const category = choice(src.category, ['trekking', 'climbing', 'expedition', 'cultural', 'wildlife', 'adventure']);
    const lodging = choice(src.lodgingStyle || src.type, ['teahouse', 'camping', 'lodge', 'hybrid'], { 'tea-house': 'teahouse', teahouse: 'teahouse' });
    const fitness = choice(src.fitnessLevel, ['low', 'moderate', 'high', 'very-high'], { veryhigh: 'very-high' });
    const routeType = choice(src.routeType, ['circular', 'linear', 'point-to-point'], { pointtopoint: 'point-to-point' });
    if (category) fields.category = category;
    if (lodging) fields.type = lodging;
    if (fitness) fields.fitnessLevel = fitness;
    putText(fields, 'technicalGrade', src.technicalGrade, 40);
    if (routeType) fields.routeType = routeType;
    const totalDistance = decimal(src.totalDistanceKm ?? src.totalDistance, 0, 5000);
    const walking = decimal(src.walkingHoursPerDay ?? src.averageWalkingHours, 0, 24);
    const restDays = whole(src.restDays, 0, 100);
    const acclimatizationDays = whole(src.acclimatizationDays, 0, 100);
    const startingAltitude = whole(src.startingAltitudeM ?? src.startingAltitude, 0, 9000);
    const averageAltitude = whole(src.averageAltitudeM ?? src.averageAltitude, 0, 9000);
    const minimumAge = whole(src.minimumAge ?? src.ageMin, 0, 120);
    const maximumAge = whole(src.maximumAge ?? src.ageMax, 0, 120);
    if (totalDistance !== undefined) fields.totalDistance = totalDistance;
    if (walking !== undefined) fields.averageWalkingHours = walking;
    if (restDays !== undefined) fields.restDays = restDays;
    if (acclimatizationDays !== undefined) fields.acclimatizationDays = acclimatizationDays;
    if (startingAltitude !== undefined) fields.startingAltitude = startingAltitude;
    if (averageAltitude !== undefined) fields.averageAltitude = averageAltitude;
    if (minimumAge !== undefined) fields['ageRestriction.min'] = minimumAge;
    if (maximumAge !== undefined && (minimumAge === undefined || maximumAge >= minimumAge)) fields['ageRestriction.max'] = maximumAge;
  }

  if (tab === 'seasons') {
    putText(fields, 'weatherConditions', src.weatherConditions, 1200);
    putList(fields, 'bestSeason', src.bestSeason);
    const availableMonths = months(src.availableMonths);
    if (availableMonths.length) fields.availableMonths = availableMonths;
    putList(fields, 'peakSeason', src.peakSeason);
    putList(fields, 'offSeason', src.offSeason);
  }

  if (tab === 'stay') {
    const standard = choice(src.accommodationStandard || src.standard, ['basic', 'standard', 'comfortable', 'luxury']);
    const sharing = choice(src.roomSharing || src.sharing, ['private', 'twin', 'shared', 'dormitory'], { 'twin-sharing': 'twin', 'private-room': 'private', 'shared-room': 'shared' });
    if (standard) fields['accommodation.standard'] = standard;
    if (sharing) fields['accommodation.sharing'] = sharing;
    putList(fields, 'accommodation.types', src.accommodationTypes);
    putList(fields, 'accommodation.facilities', src.facilities);
    putList(fields, 'meals.included', src.mealsIncluded, 6, 80);
    putList(fields, 'meals.cuisine', src.cuisine);
    putList(fields, 'meals.dietaryOptions', src.dietaryOptions);
    putText(fields, 'meals.waterAvailability', src.drinkingWater || src.waterAvailability, 240);
    putText(fields, 'meals.alcoholPolicy', src.alcoholPolicy, 240);
  }

  if (tab === 'transport') {
    putText(fields, 'transportation.startLocation', src.pickUpPoint || src.startLocation, 80);
    putText(fields, 'transportation.endLocation', src.dropOffPoint || src.endLocation, 80);
    putText(fields, 'transportation.duration', src.travelTime || src.duration, 80);
    putList(
      fields,
      'transportation.included',
      src.transportIncluded === true ? ['Transfer to the trailhead'] : src.transportIncluded === false ? [] : src.transportIncluded
    );
    putList(fields, 'transportation.vehicle', src.vehicleTypes);
    putFlag(fields, 'guide.included', src.guideIncluded);
    putFlag(fields, 'guide.porterIncluded', src.porterIncluded);
    putText(fields, 'guide.ratio', src.guideRatio, 80);
    putText(fields, 'guide.porterRatio', src.porterRatio, 80);
    putList(fields, 'guide.qualifications', src.guideQualifications);
    putList(
      fields,
      'guide.language',
      strings(src.guideLanguages, { maxItems: 8, maxLen: 160 }).map((name) => (/^nea?pali$/i.test(name) ? 'Nepali' : name))
    );
  }

  if (tab === 'health') {
    putList(fields, 'health.vaccinationsRequired', src.vaccinationsRequired);
    putList(fields, 'health.vaccinationsRecommended', src.vaccinationsRecommended);
    putText(fields, 'health.medicalChecks', src.medicalChecks, 800);
    putText(fields, 'health.altitudeSickness', src.altitudeSickness, 800);
    putText(fields, 'health.emergencyEvacuation', src.emergencyEvacuation, 800);
    const risk = choice(src.riskLevel, ['low', 'moderate', 'high', 'extreme']);
    if (risk) fields['safety.riskLevel'] = risk;
    putList(fields, 'safety.hazards', src.hazards);
    putList(fields, 'safety.safetyMeasures', src.safetyMeasures);
    putText(fields, 'safety.emergencyProcedures', src.emergencyProcedures, 800);
    putList(fields, 'safety.communicationDevices', src.communicationDevices);
    putFlag(fields, 'insurance.required', src.insuranceRequired);
    putFlag(fields, 'insurance.recommended', src.insuranceRecommended);
    putText(fields, 'insurance.minimumCoverage', src.minimumCoverage, 120);
    putList(fields, 'insurance.recommendations', src.insuranceAdvice);
  }

  if (tab === 'gear') {
    putList(fields, 'equipment.provided', src.equipmentProvided, 10);
    putList(fields, 'equipment.required', src.equipmentRequired, 12);
    putList(fields, 'equipment.recommended', src.equipmentRecommended, 12);
    putList(fields, 'equipment.rentable', src.equipmentRentable, 10);
    putList(fields, 'content.preparation', src.preparationTips);
    putList(fields, 'content.training', src.trainingAdvice);
    putText(fields, 'content.expectations', src.whatToExpect, 1200);
    putText(fields, 'content.photography', src.photography, 800);
    putText(fields, 'content.sustainability', src.responsibleTravel || src.sustainability, 800);
  }

  if (tab === 'culture') {
    putList(fields, 'cultural.communities', src.communities);
    putList(fields, 'cultural.languages', src.languages);
    putList(fields, 'cultural.traditions', src.traditions);
    putList(fields, 'cultural.etiquette', src.etiquette);
    putList(fields, 'cultural.culturalSites', src.culturalSites);
    putList(fields, 'environmental.ecosystem', src.ecosystems);
    putList(fields, 'environmental.wildlife', src.wildlife);
    putList(fields, 'environmental.flora', src.flora);
    putText(fields, 'environmental.conservation', src.conservation, 800);
    putList(fields, 'environmental.leaveNoTrace', src.leaveNoTrace);
  }

  if (tab === 'booking') {
    const permits = permitRows(src.permits);
    if (permits.length) fields.permits = permits;
    putText(fields, 'booking.leadTime', src.bookAtLeast || src.leadTime, 80);
    putFlag(fields, 'booking.customizable', src.customizable);
    putFlag(fields, 'booking.privateGroupAvailable', src.privateGroups ?? src.privateGroupAvailable);
  }

  if (tab === 'days') {
    const days = dayRows(src.days);
    if (days.length) fields.days = days;
  }

  return fields;
}

async function loadCatalog() {
  const [countries, regions, styles] = await Promise.all([
    prisma.country.findMany({ select: { id: true, name: true, slug: true } }),
    prisma.region.findMany({ select: { id: true, name: true, slug: true, countryId: true } }),
    prisma.travelStyle.findMany({ select: { slug: true, name: true } }),
  ]);
  return { countries, regions, styles };
}

function trekSelect(tab) {
  const base = { title: true, difficulty: true, durationDays: true, regionName: true, countryName: true };
  if (tab === 'basic') return { ...base, subtitle: true, summary: true, overview: true, travelStyles: true };
  if (tab === 'facts') {
    return { ...base, maxAltitudeM: true, altitudeGainM: true, bestMonths: true, groupSizeMin: true, groupSizeMax: true, content: true };
  }
  if (tab === 'pricing') return { ...base, priceFrom: true, pricePrivate: true, currency: true, pricing: true };
  if (tab === 'content') return { ...base, content: true };
  return { ...base, meta: true, summary: true };
}

function compactTrek(trek) {
  const content = trek.content && typeof trek.content === 'object' ? trek.content : {};
  const pricing = trek.pricing && typeof trek.pricing === 'object' ? trek.pricing : {};
  const meta = trek.meta && typeof trek.meta === 'object' ? trek.meta : {};
  return {
    title: trek.title,
    country: trek.countryName,
    region: trek.regionName,
    difficulty: trek.difficulty,
    durationDays: trek.durationDays,
    subtitle: trek.subtitle,
    summary: clip(trek.summary, 280),
    overview: clip(trek.overview, 500),
    travelStyles: trek.travelStyles,
    maxAltitudeM: trek.maxAltitudeM,
    altitudeGainM: trek.altitudeGainM,
    groupSizeMin: trek.groupSizeMin,
    groupSizeMax: trek.groupSizeMax,
    bestMonths: Array.isArray(trek.bestMonths) ? trek.bestMonths.map((month) => MONTHS[Number(month) - 1] || month).filter(Boolean) : undefined,
    startPoint: clip(content.startPoint || content.extra?.startPoint, 80) || undefined,
    endPoint: clip(content.endPoint || content.extra?.endPoint, 80) || undefined,
    trailCondition: clip(content.trailCondition || content.extra?.trailCondition, 240) || undefined,
    priceFrom: trek.priceFrom,
    currency: trek.currency,
    highlights: Array.isArray(content.highlights) ? content.highlights.slice(0, 4) : undefined,
    includes: Array.isArray(pricing.priceIncludes) ? pricing.priceIncludes.slice(0, 4) : undefined,
    seoTitle: meta.seoTitle,
  };
}

async function similarTreks(title, tab, trekId) {
  const words = norm(title)
    .split(' ')
    .filter((word) => word.length > 3 && !['trek', 'trekking', 'with'].includes(word))
    .slice(0, 4);
  const rows = await prisma.trek.findMany({
    where: {
      deletedAt: null,
      ...(trekId ? { id: { not: trekId } } : {}),
      OR: [{ title: { contains: title, mode: 'insensitive' } }, ...words.map((word) => ({ title: { contains: word, mode: 'insensitive' } }))],
    },
    take: 3,
    select: trekSelect(tab),
  });
  return rows.map(compactTrek);
}

async function knowledgeFor(title, tab) {
  try {
    const found = await Promise.race([
      retrieve({ question: `${title} ${tab} Himalayan trek`, k: 4 }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('retrieve timeout')), 8000)),
    ]);
    return (found.chunks || []).slice(0, 4).map((chunk) => ({
      title: clip(chunk.title, 80),
      text: clip(chunk.content, 500),
    }));
  } catch (err) {
    console.warn('[trek-fill] knowledge lookup skipped:', String(err.message).slice(0, 120));
    return [];
  }
}

function messageText(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map((part) => (typeof part === 'string' ? part : part?.text || '')).join('');
  return String(content ?? '');
}

const MIN_FIELDS = {
  basic: 4,
  facts: 5,
  pricing: 4,
  content: 2,
  seo: 2,
  profile: 8,
  seasons: 3,
  stay: 4,
  transport: 5,
  health: 6,
  gear: 5,
  culture: 5,
  booking: 2,
  days: 3,
};

function draftScore(tab, fields) {
  if (tab === 'days') return fields.days?.length || 0;
  return Object.keys(fields || {}).length;
}

function mergeDraft(first, second) {
  const out = { ...(first || {}) };
  for (const [key, value] of Object.entries(second || {})) {
    const current = out[key];
    const missing = current === undefined || current === '' || (Array.isArray(current) && current.length === 0);
    if (missing) out[key] = value;
    else if (key === 'days' && Array.isArray(value) && value.length > current.length) out[key] = value;
  }
  return out;
}

/** Model JSON sometimes writes N/A, a line break inside a string, or a trailing comma. */
export function parseFillJson(raw) {
  const text = messageText(raw).replace(/```(?:json)?/gi, '');
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) {
    try {
      return parseModelJson(raw);
    } catch {
      throw new Error('Model did not return JSON');
    }
  }
  const slice = text.slice(start, end + 1);
  const repaired = slice
    .replace(/[\u0000-\u001F]+/g, ' ')
    .replace(/:\s*(?:N\/A|n\/a|NA|undefined|None)\b/g, ': null')
    .replace(/,\s*(?:N\/A|n\/a)\b/g, ', null')
    .replace(/,\s*([}\]])/g, '$1');
  try {
    return JSON.parse(repaired);
  } catch {
    throw new Error('Model did not return JSON');
  }
}

function tokenBudget(tab) {
  if (tab === 'days') return 4500;
  if (tab === 'health' || tab === 'gear' || tab === 'culture') return 2800;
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
    if (status === 429 || /rate_limit/i.test(String(err?.message || ''))) {
      return invokeModel(messages, maxTokens, true);
    }
    if (err?.message === 'Model did not return JSON') return invokeModel(messages, maxTokens);
    throw err;
  }
}

async function loadThisTrek(trekId) {
  if (!trekId) return null;
  const trek = await prisma.trek.findFirst({
    where: { id: trekId, deletedAt: null },
    select: {
      title: true,
      difficulty: true,
      durationDays: true,
      maxAltitudeM: true,
      countryName: true,
      regionName: true,
      bestMonths: true,
      summary: true,
      content: true,
      itineraryDays: { orderBy: { dayNumber: 'asc' }, select: { title: true }, take: 30 },
    },
  });
  if (!trek) return null;
  const content = trek.content && typeof trek.content === 'object' ? trek.content : {};
  const savedDays = (trek.itineraryDays || []).map((day) => clip(day.title, 120)).filter(Boolean);
  return {
    title: trek.title,
    country: trek.countryName,
    region: trek.regionName,
    difficulty: trek.difficulty,
    durationDays: trek.durationDays,
    maxAltitudeM: trek.maxAltitudeM,
    bestMonths: Array.isArray(trek.bestMonths) ? trek.bestMonths.map((month) => MONTHS[Number(month) - 1]).filter(Boolean) : [],
    startPoint: clip(content.startPoint || content.extra?.startPoint, 80) || undefined,
    endPoint: clip(content.endPoint || content.extra?.endPoint, 80) || undefined,
    summary: clip(trek.summary, 280) || undefined,
    savedDays: savedDays.length ? savedDays : undefined,
  };
}

function wrongGateway(title, thisTrek, fields) {
  const blob = JSON.stringify(fields || {}).toLowerCase();
  const allowed = `${title} ${thisTrek?.startPoint || ''} ${thisTrek?.endPoint || ''} ${thisTrek?.region || ''} ${(thisTrek?.savedDays || []).join(' ')}`.toLowerCase();
  return /\blukla\b/.test(blob) && !/\blukla\b|\beverest\b/.test(allowed);
}

/**
 * @returns {{ fields: object, sources: string[] }}
 */
export async function fillTrekTab({ title, tab, trekId, known = {} }) {
  const catalog = await loadCatalog();
  const [similar, knowledge, thisTrek] = await Promise.all([
    similarTreks(title, tab, trekId),
    knowledgeFor(title, tab),
    loadThisTrek(trekId),
  ]);

  const catalogue = {
    countries: catalog.countries.map((item) => item.name),
    regions: catalog.regions.map((item) => item.name),
    styles: catalog.styles.map((item) => item.name),
  };

  const messages = [
    {
      role: 'system',
      content: [
        'You draft English fields for one tab of a Himalayan trek listing for Yatra Himalaya.',
        'Use the catalogue and the notes when they match this route. When the route in the title is well known, draft a practical value for every key on this tab, including numbers. Use null only when a key does not apply. If a fact is not supported and the route is unclear, leave that key out.',
        'Stay on the route named in the title. Do not mix in places, glaciers, flights, or prices from a different region.',
        'If alreadyChosen.startPoint is set, begin transport and day 1 from that place. Use Lukla only when the title, start point, or saved days name Lukla or Everest.',
        'When alreadyChosen.savedDays is present, keep that walking order unless a day title is empty.',
        'For facts, include the usual start, end, season months, and a short trail note when the route is well known.',
        'Keywords must be a JSON array of short phrases.',
        'Do not invent photo links, file links, map images, publish status, or a different trek title.',
        'Prices and permit costs are draft suggestions for the editor to check.',
        'Return only one JSON object with every key listed for this tab. No markdown. Use null for a value you cannot fill. Never write N/A. Keep every string on one line.',
        `Keys for this tab: ${TAB_GUIDE[tab]}.`,
      ].join(' '),
    },
    {
      role: 'user',
      content: JSON.stringify({
        title: thisTrek?.title || title,
        tab,
        alreadyChosen: { ...known, ...(thisTrek || {}) },
        catalogue,
        similarTreks: similar,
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

  let fields = sanitizeTab(tab, raw, catalog);
  const knownDuration = thisTrek?.durationDays || known.durationDays;
  const need = tab === 'days' ? Math.min(Math.max(Number(knownDuration) || 0, MIN_FIELDS.days), 20) : MIN_FIELDS[tab] || 3;
  const offRoute = wrongGateway(title, thisTrek, fields);
  if (draftScore(tab, fields) < need || offRoute) {
    try {
      const again = await askModel(
        [
          ...messages,
          { role: 'assistant', content: JSON.stringify(raw) },
          {
            role: 'user',
            content: offRoute
              ? `That draft used Lukla, which is not on this trek. Start from ${thisTrek?.startPoint || 'the place named for this route'} and return every key again.`
              : 'That draft left keys empty. Return the same JSON object again with a practical value for every key on this tab.',
          },
        ],
        tokenBudget(tab)
      );
      const second = sanitizeTab(tab, again, catalog);
      fields = offRoute && draftScore(tab, second) ? second : mergeDraft(fields, second);
    } catch (err) {
      if (!draftScore(tab, fields)) throw err;
    }
  }

  if (wrongGateway(title, thisTrek, fields)) {
    if (tab === 'days' && Array.isArray(fields.days)) {
      fields.days = fields.days.filter((day) => !/\blukla\b/i.test(`${day.title} ${day.description}`));
      if (!fields.days.length) delete fields.days;
    } else {
      for (const [key, value] of Object.entries(fields)) {
        if (/\blukla\b/i.test(JSON.stringify(value))) delete fields[key];
      }
    }
  }

  if (tab === 'basic') {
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
