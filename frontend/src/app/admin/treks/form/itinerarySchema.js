import { Route, Map as MapIcon } from 'lucide-react';
import createSchemaEngine from '@/components/admin/schemaForm/engine';
import { getAt, isBlank } from '@/components/admin/schemaForm/paths';
import { changedTrekMedia, storedTrekMedia } from '@/lib/trekMediaForm';
import { ItineraryMapSettings } from './TrekMediaSettings';

/**
 * "Itinerary" form of a trek: the day-by-day plan and the route map images.
 * Same engine, tabs and EN / FR switch as the other trek forms. Days are saved together (order,
 * additions, deletions and French text) through `PUT /api/treks/:id/itinerary`.
 *
 * French text is stored on the trek as `translations.fr.itinerary` (one entry per day, by position),
 * which is exactly what the public trek page reads.
 */

const f = (path, label, type, extra = {}) => ({ path, label, type, ...extra });

export const ITINERARY_TABS = [
  {
    id: 'days',
    label: 'Day by day',
    icon: Route,
    title: 'Day-by-day itinerary',
    description: 'One card per day, in the order travellers walk it. Use the arrows to reorder; days are numbered automatically.',
    sections: [
      {
        fields: [
          f('days', 'Days', 'rows', {
            translate: 'ai',
            itemLabel: 'Day',
            addLabel: 'Add a day',
            reorder: true,
            collapsible: true,
            stringKey: 'title',
            fields: [
              { key: 'title', label: 'Title', type: 'text', translate: 'ai', placeholder: 'e.g. Lukla to Phakding', span: 2 },
              { key: 'altitude', label: 'Altitude at end of day (m)', type: 'number' },
              { key: 'distanceKm', label: 'Distance (km)', type: 'number' },
              { key: 'accommodation', label: 'Accommodation', type: 'text', translate: 'ai', placeholder: 'e.g. Teahouse' },
              { key: 'meals', label: 'Meals', type: 'text', translate: 'ai', placeholder: 'e.g. Breakfast, lunch, dinner' },
              { key: 'description', label: 'Description', type: 'textarea', translate: 'ai', span: 2 },
            ],
          }),
        ],
      },
    ],
  },
  {
    id: 'map',
    label: 'Route map',
    icon: MapIcon,
    title: 'Route map images',
    description: 'Maps and elevation profiles shown on the trek page. Separate from the photo gallery.',
    neutral: true,
    sections: [
      {
        fields: [
          f('itineraryImages', 'Route map images', 'images', {
            max: 10,
            folder: 'treks',
            folderBy: 'slug',
            folderSuffix: 'itinerary',
            addLabel: 'Add route map images',
            contain: true,
            captions: true,
          }),
        ],
      },
      {
        fields: [f('routeMapDisplay', 'Route map display', 'custom', { component: ItineraryMapSettings })],
      },
    ],
  },
];

const TEXT_KEYS = ['title', 'description', 'accommodation', 'meals'];

const rowFromDay = (d) => ({
  id: d.id,
  title: d.title ?? '',
  altitude: d.altitude ?? '',
  distanceKm: d.distanceKm ?? '',
  accommodation: d.accommodation ?? '',
  meals: d.meals ?? '',
  description: d.description ?? '',
});

const engine = createSchemaEngine({
  tabs: ITINERARY_TABS,
  extras: () => ({ title: '', slug: '', mediaDisplay: {}, savedMediaDisplay: {} }),
  fromApi: (merged, trek) => {
    const days = (Array.isArray(trek.itineraryDays) ? trek.itineraryDays : [])
      .slice()
      .sort((a, b) => a.dayNumber - b.dayNumber)
      .map(rowFromDay);
    // French days are stored by day number; line them up with the English rows by position
    const fr = Array.isArray(trek.translations?.fr?.itinerary) ? trek.translations.fr.itinerary : [];
    const frDays = days.map((_, i) => {
      const entry = fr.find((x) => x && Number(x.day) === i + 1) || fr[i] || {};
      return Object.fromEntries(TEXT_KEYS.map((k) => [k, typeof entry[k] === 'string' ? entry[k] : '']));
    });
    return {
      ...merged,
      title: trek.title || '',
      slug: trek.slug || '',
      days,
      mediaDisplay: storedTrekMedia(trek),
      savedMediaDisplay: storedTrekMedia(trek),
      itineraryImages: Array.isArray(trek.itineraryImages) ? trek.itineraryImages.filter((i) => i && i.url) : [],
      translations: { ...(merged.translations || {}), fr: { ...(merged.translations?.fr || {}), days: frDays } },
    };
  },
  // The engine keeps only fields the form owns; shape them for the itinerary endpoint
  toApi: (payload, formData) => {
    const days = Array.isArray(formData.days) ? formData.days : [];
    const frDays = Array.isArray(formData.translations?.fr?.days) ? formData.translations.fr.days : [];
    const changed = changedTrekMedia(formData, ['routeMaps']);
    return {
      ...(changed.routeMaps ? { routeMapDisplay: changed.routeMaps } : {}),
      days: days.map((d) => ({
        ...(d.id ? { id: d.id } : {}),
        title: String(d.title ?? '').trim(),
        description: d.description ?? '',
        altitude: d.altitude === '' || d.altitude == null ? null : Number(d.altitude),
        distanceKm: d.distanceKm === '' || d.distanceKm == null ? null : Number(d.distanceKm),
        accommodation: d.accommodation ?? '',
        meals: d.meals ?? '',
      })),
      itineraryImages: payload.itineraryImages || [],
      translations: {
        fr: {
          itinerary: days.map((_, i) => ({
            day: i + 1,
            ...Object.fromEntries(TEXT_KEYS.map((k) => [k, String(frDays[i]?.[k] ?? '').trim()])),
          })),
        },
      },
    };
  },
});

export const ITINERARY_ENGINE = engine;

/** Mirrors the API rules. Returns `{ path: message }`. */
export function validateItinerary(data) {
  const errors = {};
  const days = getAt(data, 'days') || [];
  if (days.length > 60) errors.days = 'A trek can have at most 60 days';
  days.forEach((d, i) => {
    if (isBlank(d.title) && !errors.days) errors.days = `Day ${i + 1} needs a title`;
    const alt = d.altitude === '' || d.altitude == null ? null : Number(d.altitude);
    if (alt !== null && (!Number.isFinite(alt) || alt < 0 || alt > 9000) && !errors.days) errors.days = `Day ${i + 1}: altitude must be between 0 and 9000 m`;
    const dist = d.distanceKm === '' || d.distanceKm == null ? null : Number(d.distanceKm);
    if (dist !== null && (!Number.isFinite(dist) || dist < 0 || dist > 1000) && !errors.days) errors.days = `Day ${i + 1}: distance must be between 0 and 1000 km`;
  });
  return errors;
}
