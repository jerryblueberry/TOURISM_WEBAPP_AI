import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';

const fail = (field, message, status = 400) => {
  throw new AppError(message, status, { fields: { [field]: message } });
};

/** Database rules for travel-info writes: friendly slug conflicts and real country ids. */
export async function beforeTravelInfoSave(data, existing, _req, db = prisma) {
  if (data.slug && (!existing || existing.slug !== data.slug)) {
    const clash = await db.travelInfo.findFirst({
      where: { slug: data.slug, ...(existing ? { NOT: { id: existing.id } } : {}) },
      select: { title: true },
    });
    if (clash) fail('slug', `The URL slug "${data.slug}" is already used by "${clash.title}". Choose a different slug.`, 409);
  }

  if (data.countryIds?.length) {
    const found = await db.country.findMany({ where: { id: { in: data.countryIds } }, select: { id: true } });
    if (found.length !== data.countryIds.length) {
      fail('countryIds', 'One of the selected countries no longer exists. Remove it and try again.');
    }
  }
}

/** Remove the guide's photo gallery so it does not linger as an orphan. */
export async function afterTravelInfoDelete(existing, db = prisma) {
  await db.gallery.deleteMany({ where: { entityType: 'travelInfo', entityId: existing.id } });
}
