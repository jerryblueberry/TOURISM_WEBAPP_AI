import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';

/**
 * Database-backed rules for travel style writes. Kept out of the mapper so the mapper stays pure and
 * unit-testable; wired into the CRUD router in routes/index.js.
 *
 * Treks, tours and activities point at a style by its slug (`travelStyles: string[]`), so the slug is
 * more than a URL: changing or deleting it has to be carried through to those rows.
 */

const fail = (field, message, status = 400) => {
  throw new AppError(message, status, { fields: { [field]: message } });
};

/** Friendly slug conflict (the unique index would otherwise return a raw database error). */
export async function beforeTravelStyleSave(data, existing, _req, db = prisma) {
  if (data.slug && (!existing || existing.slug !== data.slug)) {
    const clash = await db.travelStyle.findFirst({
      where: { slug: data.slug, ...(existing ? { NOT: { id: existing.id } } : {}) },
      select: { name: true },
    });
    if (clash) fail('slug', `The URL slug "${data.slug}" is already used by "${clash.name}". Choose a different slug.`, 409);
  }
}

/**
 * After a slug change keep every trek, tour and activity attached to the style, and leave a
 * permanent redirect so the old public address (and any link to it) keeps working.
 */
export async function afterTravelStyleSave(item, existing, db = prisma) {
  if (!existing || existing.slug === item.slug) return;
  const [from, to] = [existing.slug, item.slug];
  await db.$executeRaw`UPDATE "Trek" SET "travelStyles" = array_replace("travelStyles", ${from}, ${to}) WHERE ${from} = ANY("travelStyles")`;
  await db.$executeRaw`UPDATE "Tour" SET "travelStyles" = array_replace("travelStyles", ${from}, ${to}) WHERE ${from} = ANY("travelStyles")`;
  await db.$executeRaw`UPDATE "Activity" SET "travelStyles" = array_replace("travelStyles", ${from}, ${to}) WHERE ${from} = ANY("travelStyles")`;

  // A redirect from the new address back to itself (when a slug is changed back) would loop.
  await db.redirect.deleteMany({ where: { fromPath: `/styles/${to}` } });
  await db.redirect.upsert({
    where: { fromPath: `/styles/${from}` },
    update: { toPath: `/styles/${to}`, statusCode: 301 },
    create: { fromPath: `/styles/${from}`, toPath: `/styles/${to}`, statusCode: 301 },
  });
}

/** Detach the deleted style from treks/tours/activities and remove its photo gallery. */
export async function afterTravelStyleDelete(existing, db = prisma) {
  const slug = existing.slug;
  await db.$executeRaw`UPDATE "Trek" SET "travelStyles" = array_remove("travelStyles", ${slug}) WHERE ${slug} = ANY("travelStyles")`;
  await db.$executeRaw`UPDATE "Tour" SET "travelStyles" = array_remove("travelStyles", ${slug}) WHERE ${slug} = ANY("travelStyles")`;
  await db.$executeRaw`UPDATE "Activity" SET "travelStyles" = array_remove("travelStyles", ${slug}) WHERE ${slug} = ANY("travelStyles")`;
  await db.gallery.deleteMany({ where: { entityType: 'travelStyle', entityId: existing.id } });
}

/** How many treks and tours use each style slug. Shown in the admin list and the delete warning. */
export async function styleUsage(db = prisma) {
  const [treks, tours] = await Promise.all([
    db.trek.findMany({ where: { deletedAt: null }, select: { travelStyles: true } }),
    db.tour.findMany({ select: { travelStyles: true } }),
  ]);
  const usage = {};
  const bump = (slug, key) => {
    usage[slug] = usage[slug] || { treks: 0, tours: 0 };
    usage[slug][key] += 1;
  };
  for (const t of treks) for (const slug of new Set(t.travelStyles || [])) bump(slug, 'treks');
  for (const t of tours) for (const slug of new Set(t.travelStyles || [])) bump(slug, 'tours');
  return usage;
}
