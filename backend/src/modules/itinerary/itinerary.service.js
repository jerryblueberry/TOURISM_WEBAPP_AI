import { z } from 'zod';
import { mergeTrekMedia, trekMediaErrors } from '@tourism/shared';
import { AppError } from '../../lib/errors.js';

/**
 * Saves a whole itinerary in one go: day rows (in the order sent), the French text for each day
 * and the route map images. The Itinerary editor works on the full list, so reordering, adding and
 * deleting days is one atomic change instead of many partial requests.
 */

export const MAX_DAYS = 60;
export const MAX_ROUTE_IMAGES = 20;

const text = (max) => z.string().max(max).nullish();
/** An empty form field arrives as '' and must mean "no value", not 0. */
const emptyToNull = (v) => (v === '' || (typeof v === 'string' && v.trim() === '') ? null : v);

export const daySchema = z.object({
  id: z.string().min(1).max(60).nullish(),
  title: z.string().trim().min(1, 'Every day needs a title').max(200),
  description: text(10000),
  altitude: z.preprocess(emptyToNull, z.coerce.number().int().min(0).max(9000).nullish()),
  distanceKm: z.preprocess(emptyToNull, z.coerce.number().min(0).max(1000).nullish()),
  accommodation: text(200),
  meals: text(200),
});

const frDaySchema = z.object({
  day: z.coerce.number().int().min(1).max(MAX_DAYS).optional(),
  title: text(200),
  description: text(10000),
  accommodation: text(200),
  meals: text(200),
});

export const saveSchema = z.object({
  days: z.array(daySchema).max(MAX_DAYS, `A trek can have at most ${MAX_DAYS} days`),
  translations: z.object({ fr: z.object({ itinerary: z.array(frDaySchema).max(MAX_DAYS) }).partial() }).partial().optional(),
  itineraryImages: z.array(z.record(z.any())).max(MAX_ROUTE_IMAGES).optional(),
  routeMapDisplay: z
    .record(z.any())
    .superRefine((value, ctx) => {
      for (const message of Object.values(trekMediaErrors({ routeMaps: value }))) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message });
      }
    })
    .optional(),
});

const blankToNull = (v) => (v === undefined || v === null || String(v).trim() === '' ? null : v);

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Keeps only non-empty French strings, one entry per day (position = day number). */
export function cleanFrenchDays(list, dayCount) {
  return (Array.isArray(list) ? list : []).slice(0, dayCount).map((d, i) => {
    const out = { day: i + 1 };
    for (const key of ['title', 'description', 'accommodation', 'meals']) {
      const v = typeof d?.[key] === 'string' ? d[key].trim() : '';
      if (v) out[key] = v;
    }
    return out;
  });
}

/**
 * @param {object} db   Prisma client (or transaction client)
 * @param {string} trekId
 * @param {object} input already validated with `saveSchema`
 */
export async function saveItinerary(db, trekId, input) {
  const trek = await db.trek.findUnique({
    where: { id: trekId },
    select: { id: true, translations: true, ...(input.routeMapDisplay ? { content: true } : {}) },
  });
  if (!trek) throw new AppError('Trek not found', 404);

  const existing = await db.itineraryDay.findMany({ where: { trekId }, select: { id: true } });
  const existingIds = new Set(existing.map((d) => d.id));

  const ids = input.days.map((d) => d.id).filter(Boolean);
  if (new Set(ids).size !== ids.length) throw new AppError('The same day was sent twice. Reload the page and try again.', 400);
  const unknown = ids.filter((id) => !existingIds.has(id));
  if (unknown.length) throw new AppError('Some days no longer exist. Reload the page to see the current itinerary.', 409);

  const keep = new Set(ids);
  const removed = existing.filter((d) => !keep.has(d.id)).map((d) => d.id);
  if (removed.length) await db.itineraryDay.deleteMany({ where: { id: { in: removed } } });

  // (trekId, dayNumber) is unique: park the kept days on temporary numbers so they can swap places freely
  for (let i = 0; i < ids.length; i += 1) {
    await db.itineraryDay.update({ where: { id: ids[i] }, data: { dayNumber: 1000 + i } });
  }

  for (let i = 0; i < input.days.length; i += 1) {
    const d = input.days[i];
    const data = {
      dayNumber: i + 1,
      title: d.title.trim(),
      description: blankToNull(d.description),
      altitude: blankToNull(d.altitude),
      distanceKm: blankToNull(d.distanceKm),
      accommodation: blankToNull(d.accommodation),
      meals: blankToNull(d.meals),
    };
    if (d.id) await db.itineraryDay.update({ where: { id: d.id }, data });
    else await db.itineraryDay.create({ data: { ...data, trekId } });
  }

  const trekData = {};
  if (input.translations?.fr && Object.prototype.hasOwnProperty.call(input.translations.fr, 'itinerary')) {
    const translations = isObj(trek.translations) ? trek.translations : {};
    const fr = isObj(translations.fr) ? translations.fr : {};
    trekData.translations = { ...translations, fr: { ...fr, itinerary: cleanFrenchDays(input.translations.fr.itinerary, input.days.length) } };
  }
  if (input.itineraryImages) trekData.itineraryImages = input.itineraryImages;
  if (input.routeMapDisplay) {
    const content = isObj(trek.content) ? trek.content : {};
    trekData.content = {
      ...content,
      mediaDisplay: mergeTrekMedia(content.mediaDisplay, { routeMaps: input.routeMapDisplay }),
    };
  }
  if (Object.keys(trekData).length) await db.trek.update({ where: { id: trekId }, data: trekData });

  return db.itineraryDay.findMany({ where: { trekId }, orderBy: { dayNumber: 'asc' } });
}
