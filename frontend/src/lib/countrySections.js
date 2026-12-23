import { has, list } from '@/app/components/yh/primitives';

/**
 * Long country page sections that are fetched when the visitor scrolls near them (see CountryPageClient).
 * `fields`: what the section reads from the country. `shown`: whether it has anything to show.
 */
const SECTIONS = {
  places: {
    fields: ['content.attractions'],
    shown: (c) => list(c.content?.attractions).length > 0,
  },
  trekking: {
    fields: ['trekking'],
    shown: ({ trekking }) => has(trekking?.guides) || list(trekking?.permits).length > 0 || has(trekking?.equipment?.essential),
  },
  climate: {
    fields: ['climate', 'seasons'],
    shown: (c) => list(c.seasons).length > 0 || has(c.climate),
  },
  travel: {
    fields: ['visaRequired', 'visaTypes', 'vaccinations', 'travelWarnings', 'safety'],
    shown: (c) =>
      has(c.visaRequired) ||
      [c.vaccinations, c.travelWarnings, c.safety?.concerns, c.safety?.healthRisks, c.safety?.emergencyNumbers].some((v) => list(v).length > 0),
  },
  culture: {
    fields: ['culture', 'religion', 'ethnicGroups'],
    shown: ({ culture, religion, ethnicGroups }) =>
      has(culture?.food?.cuisine) ||
      has(culture?.dressCode) ||
      [culture?.traditions, culture?.etiquette, culture?.festivals, religion, ethnicGroups].some((v) => list(v).length > 0),
  },
  faq: {
    fields: ['content.faqs'],
    shown: (c) => list(c.content?.faqs).some((f) => f.question && f.answer),
  },
};

export const shownSections = (country) => Object.keys(SECTIONS).filter((id) => SECTIONS[id].shown(country));

/** The part of the country one section needs, or null for an unknown section. */
export function sectionData(country, id) {
  if (!Object.hasOwn(SECTIONS, id)) return null;
  const data = {};
  for (const field of SECTIONS[id].fields) {
    const [key, child] = field.split('.');
    const value = child ? country[key]?.[child] : country[key];
    if (value == null) continue;
    if (child) data[key] = { ...data[key], [child]: value };
    else data[key] = value;
  }
  return data;
}

/** Puts fetched sections back into the country the page started with. */
export const withSections = (country, parts) =>
  parts.reduce((all, part) => ({ ...all, ...part, content: { ...all.content, ...part.content } }), country);
