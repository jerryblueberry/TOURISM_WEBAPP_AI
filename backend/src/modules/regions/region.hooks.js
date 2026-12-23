import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';

/**
 * Database-backed rules for region writes. Kept out of the mapper so the mapper stays pure and
 * unit-testable; wired into the CRUD router in routes/index.js.
 */

/** Checks the country exists, keeps the denormalised `countryName` in sync, and gives a friendly slug conflict. */
export async function beforeRegionSave(data, existing, _req, db = prisma) {
  if (data.countryId) {
    const country = await db.country.findUnique({ where: { id: data.countryId }, select: { name: true } });
    if (!country) {
      throw new AppError('The selected country no longer exists.', 400, {
        fields: { countryId: 'The selected country no longer exists.' },
      });
    }
    data.countryName = country.name;
  }

  if (data.slug && (!existing || existing.slug !== data.slug)) {
    const clash = await db.region.findFirst({
      where: { slug: data.slug, ...(existing ? { NOT: { id: existing.id } } : {}) },
      select: { name: true },
    });
    if (clash) {
      const message = `The URL slug "${data.slug}" is already used by "${clash.name}". Choose a different slug.`;
      throw new AppError(message, 409, { fields: { slug: message } });
    }
  }
}

/** Deleting a region would silently detach its treks/tours, so refuse until they are moved. */
export async function beforeRegionDelete(existing, _req, db = prisma) {
  const [treks, tours] = await Promise.all([
    db.trek.count({ where: { regionId: existing.id, deletedAt: null } }),
    db.tour.count({ where: { regionId: existing.id } }),
  ]);
  if (treks || tours) {
    const parts = [treks && `${treks} trek${treks === 1 ? '' : 's'}`, tours && `${tours} tour${tours === 1 ? '' : 's'}`]
      .filter(Boolean)
      .join(' and ');
    throw new AppError(
      `${existing.name} still has ${parts}. Move them to another region (or hide this region instead) before deleting it.`,
      409
    );
  }
}

/** Remove the region's photo galleries so they do not linger as orphans. */
export async function afterRegionDelete(existing, db = prisma) {
  await db.gallery.deleteMany({ where: { entityType: 'region', entityId: existing.id } });
}
