import { has, list } from '@/app/components/yh/primitives';

/** True when a value, list or nested object holds something a visitor can read. */
export function filled(value) {
  if (value == null || value === '' || value === false) return false;
  if (Array.isArray(value)) return value.some(filled);
  if (typeof value === 'object') return Object.values(value).some(filled);
  return true;
}

const texts = (value) => list(value).map((item) => (typeof item === 'string' ? item : item?.name || item?.title || '')).filter(Boolean);

/**
 * Long trek page sections fetched when the visitor scrolls near them.
 * `fields` is what the section reads. `shown` is whether it has anything to show.
 */
const SECTIONS = {
  gallery: {
    fields: [],
    shown: (_trek, extra) => (extra?.galleryCount || 0) > 0 || list(extra?.routeImages).length > 0,
  },
  stay: {
    fields: ['accommodation', 'meals', 'transportation', 'guide'],
    shown: (trek) => [trek.accommodation, trek.meals, trek.transportation, trek.guide].some(filled),
  },
  seasons: {
    fields: ['weatherConditions', 'bestSeason', 'peakSeason', 'offSeason', 'availableMonths', 'trailCondition'],
    shown: (trek) =>
      has(trek.weatherConditions) ||
      has(trek.trailCondition) ||
      [trek.bestSeason, trek.peakSeason, trek.offSeason, trek.availableMonths].some((v) => texts(v).length > 0),
  },
  prepare: {
    fields: [
      'equipment', 'health', 'safety', 'insurance', 'permits', 'fitnessLevel', 'technicalGrade',
      'restDays', 'acclimatizationDays', 'startingAltitude', 'averageAltitude', 'ageRestriction',
      'content',
    ],
    shown: (trek) =>
      [trek.equipment, trek.health, trek.safety, trek.insurance, trek.permits, trek.ageRestriction].some(filled) ||
      [trek.content?.preparation, trek.content?.training].some((v) => texts(v).length > 0) ||
      [trek.content?.expectations, trek.content?.photography, trek.content?.sustainability, trek.fitnessLevel, trek.technicalGrade].some(has) ||
      [trek.restDays, trek.acclimatizationDays, trek.startingAltitude, trek.averageAltitude].some((v) => v != null && v !== ''),
  },
  culture: {
    fields: ['cultural', 'environmental'],
    shown: (trek) => filled(trek.cultural) || filled(trek.environmental),
  },
  faq: {
    fields: ['content'],
    shown: (trek) => list(trek.content?.faq).some((f) => f?.question && f?.answer),
  },
};

export const shownSections = (trek, extra) => Object.keys(SECTIONS).filter((id) => SECTIONS[id].shown(trek, extra));

/** The part of the trek one section needs, or null for an unknown section. */
export function sectionData(trek, id, extra) {
  if (!Object.hasOwn(SECTIONS, id)) return null;
  if (id === 'gallery') {
    return {
      gallery: extra?.gallery || null,
      routeImages: extra?.routeImages || [],
    };
  }
  const data = {};
  for (const field of SECTIONS[id].fields) {
    if (field === 'content') {
      const content = trek.content || {};
      if (id === 'faq') data.content = { faq: content.faq || [] };
      else {
        data.content = {
          preparation: content.preparation,
          training: content.training,
          expectations: content.expectations,
          photography: content.photography,
          sustainability: content.sustainability,
        };
      }
      continue;
    }
    if (trek[field] != null) data[field] = trek[field];
  }
  return data;
}

/** Puts fetched sections back into the trek the page started with. */
export const withSections = (trek, parts) =>
  parts.reduce(
    (all, part) => ({
      ...all,
      ...part,
      content: { ...all.content, ...part?.content },
    }),
    trek
  );
