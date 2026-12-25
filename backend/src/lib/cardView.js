/**
 * `?view=card` on a public list: only what a card shows. A full trek is about 11 KB (every FAQ, itinerary day
 * and both languages), so loading whole records for a page of cards gets slower with every trek added.
 */
const CARD_KEYS = [
  'id', '_id', 'slug', 'name', 'title', 'subtitle', 'place', 'flag', 'code',
  'image', 'featuredImage', 'heroImage', 'description', 'shortDescription', 'overview', 'highlights',
  'country', 'countryId', 'countryName', 'countrySlug', 'region', 'regionId', 'regionName',
  'duration', 'durationDays', 'maxAltitude', 'difficulty', 'altitude', 'accessibility',
  'pricing', 'priceFrom', 'stats', 'trekCount', 'travelStyles', 'categories', 'category', 'type',
  'featured', 'popular', 'visible', 'updatedAt',
];
const TEXT_KEYS = ['name', 'title', 'subtitle', 'description', 'shortDescription', 'overview', 'highlights', 'accessibility'];

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const pick = (source, keys) =>
  Object.fromEntries(keys.filter((key) => source[key] !== undefined && source[key] !== null).map((key) => [key, source[key]]));

export function toCard(item) {
  const card = pick(item, CARD_KEYS);
  if (isObject(item.translations)) {
    card.translations = Object.fromEntries(
      Object.entries(item.translations)
        .filter(([, text]) => isObject(text))
        .map(([language, text]) => [language, pick(text, TEXT_KEYS)])
    );
  }
  return card;
}
