/**
 * What a card needs, and nothing else.
 * Everything passed to a client component is also written into the page HTML, so a list of full
 * records (itineraries, FAQs, both languages) makes pages several times heavier than what is shown.
 */
const CARD_KEYS = [
  'id', '_id', 'slug', 'name', 'title', 'subtitle', 'place', 'flag', 'code',
  'image', 'featuredImage', 'heroImage', 'description', 'shortDescription', 'overview', 'highlights',
  'country', 'countryId', 'countryName', 'region', 'regionId', 'regionName',
  'duration', 'maxAltitude', 'difficulty', 'altitude', 'accessibility',
  'pricing', 'priceFrom', 'stats', 'trekStats', 'featured', 'popular', 'visible',
];
const TEXT_KEYS = ['name', 'title', 'subtitle', 'description', 'shortDescription', 'overview', 'highlights', 'accessibility'];

const pick = (source, keys) =>
  Object.fromEntries(keys.filter((key) => source[key] !== undefined && source[key] !== null).map((key) => [key, source[key]]));

export function toCardFields(item) {
  if (!item) return null;
  const card = pick(item, CARD_KEYS);
  if (item.translations && typeof item.translations === 'object') {
    card.translations = Object.fromEntries(
      Object.entries(item.translations)
        .filter(([, text]) => text && typeof text === 'object')
        .map(([lang, text]) => [lang, pick(text, TEXT_KEYS)])
    );
  }
  return card;
}

/** Name and slug only, for filter dropdowns and counts. */
export const toOption = (item) => pick(item, ['id', '_id', 'slug', 'name', 'flag', 'country', 'countryId']);
