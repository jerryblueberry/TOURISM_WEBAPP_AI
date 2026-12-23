import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';

/**
 * Database-backed rules for tour writes. Kept out of the mapper so the mapper stays pure and
 * unit-testable; wired into the CRUD router in routes/index.js.
 */

const fail = (field, message, status = 400) => {
  throw new AppError(message, status, { fields: { [field]: message } });
};

/** Checks the location chain (country > region > trek) and gives a friendly slug conflict. */
export async function beforeTourSave(data, existing, _req, db = prisma) {
  const countryId = data.countryId !== undefined ? data.countryId : existing?.countryId;
  const regionId = data.regionId !== undefined ? data.regionId : existing?.regionId;

  // Only validate what this request changes, so unrelated edits never fail on old data.
  if (data.countryId) {
    const country = await db.country.findUnique({ where: { id: data.countryId }, select: { id: true } });
    if (!country) fail('countryId', 'The selected country no longer exists.');
  }
  if (data.regionId) {
    const region = await db.region.findUnique({ where: { id: data.regionId }, select: { countryId: true, name: true } });
    if (!region) fail('regionId', 'The selected region no longer exists.');
    if (countryId && region.countryId && region.countryId !== countryId) {
      fail('regionId', `${region.name} is not in the selected country. Choose a region from that country.`);
    }
  }
  if (data.trekId) {
    const trek = await db.trek.findFirst({ where: { id: data.trekId, deletedAt: null }, select: { regionId: true, title: true } });
    if (!trek) fail('trekId', 'The selected trek no longer exists.');
    if (regionId && trek.regionId && trek.regionId !== regionId) {
      fail('trekId', `${trek.title} is not in the selected region. Choose a trek from that region.`);
    }
  }
  if (data.relatedTourIds?.length && existing && data.relatedTourIds.includes(existing.id)) {
    fail('relatedTourIds', 'A tour cannot be related to itself.');
  }

  if (data.slug && (!existing || existing.slug !== data.slug)) {
    const clash = await db.tour.findFirst({
      where: { slug: data.slug, ...(existing ? { NOT: { id: existing.id } } : {}) },
      select: { title: true },
    });
    if (clash) fail('slug', `The URL slug "${data.slug}" is already used by "${clash.title}". Choose a different slug.`, 409);
  }
}

/** Remove the tour's photo galleries so they do not linger as orphans. */
export async function afterTourDelete(existing, db = prisma) {
  await db.gallery.deleteMany({ where: { entityType: 'tour', entityId: existing.id } });
}
