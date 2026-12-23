import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';

/**
 * Database-backed rules for trek writes. Kept out of the mapper so the mapper stays pure and
 * unit-testable; wired into the CRUD router in routes/index.js.
 */

const fail = (field, message, status = 400) => {
  throw new AppError(message, status, { fields: { [field]: message } });
};

const SAME = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** Location chain, slug uniqueness, travel-style references and the denormalised place names. */
export async function beforeTrekSave(data, existing, _req, db = prisma) {
  const countryId = data.countryId !== undefined ? data.countryId : existing?.countryId;
  const regionId = data.regionId !== undefined ? data.regionId : existing?.regionId;

  let country = null;
  let region = null;
  if (data.countryId) {
    country = await db.country.findUnique({ where: { id: data.countryId }, select: { id: true, name: true } });
    if (!country) fail('countryId', 'The selected country no longer exists.');
  }
  if (data.regionId) {
    region = await db.region.findUnique({ where: { id: data.regionId }, select: { id: true, name: true, countryId: true } });
    if (!region) fail('regionId', 'The selected region no longer exists.');
    if (countryId && region.countryId && region.countryId !== countryId) {
      fail('regionId', `${region.name} is not in the selected country. Choose a region from that country.`);
    }
  }
  // Changing the country without touching the region must not leave a region from another country behind
  if (data.countryId !== undefined && data.regionId === undefined && existing?.regionId && countryId) {
    const current = await db.region.findUnique({ where: { id: existing.regionId }, select: { countryId: true, name: true } });
    if (current?.countryId && current.countryId !== countryId) {
      fail('regionId', `${current.name} is not in the selected country. Choose a region from that country.`);
    }
  }

  // Keep the denormalised names (used by listings and search) in step with the ids
  if (data.countryId !== undefined) data.countryName = country?.name ?? null;
  if (data.regionId !== undefined) data.regionName = region?.name ?? null;

  if (data.slug && (!existing || existing.slug !== data.slug)) {
    const clash = await db.trek.findFirst({
      where: { slug: data.slug, ...(existing ? { NOT: { id: existing.id } } : {}) },
      select: { title: true },
    });
    if (clash) fail('slug', `The URL slug "${data.slug}" is already used by "${clash.title}". Choose a different slug.`, 409);
  }

  if (data.travelStyles?.length) {
    const known = await db.travelStyle.findMany({ where: { slug: { in: data.travelStyles } }, select: { slug: true } });
    const missing = data.travelStyles.filter((s) => !known.some((k) => k.slug === s));
    if (missing.length) fail('travelStyles', `Unknown travel style: ${missing.join(', ')}. Create it under Styles first.`);
  }

  const status = data.status || existing?.status;
  if (status === 'PUBLISHED' && !existing?.publishedAt && data.publishedAt === undefined) data.publishedAt = new Date();
}

/** Public path of a trek, or null when it has no country/region yet. */
const publicPath = (countrySlug, regionSlug, slug) => (countrySlug && regionSlug && slug ? `/${countrySlug}/${regionSlug}/${slug}` : null);

/**
 * Best effort, after a successful save:
 *  - mirrors `content.faq` into the Faq table (the chatbot indexes that table),
 *  - leaves a 301 from the old public URL when the slug or location changed.
 */
export async function afterTrekSave(item, existing, db = prisma) {
  const faq = Array.isArray(item.content?.faq) ? item.content.faq : null;
  const previous = Array.isArray(existing?.content?.faq) ? existing.content.faq : null;
  if (faq && !SAME(faq, previous)) {
    await db.faq.deleteMany({ where: { trekId: item.id } });
    if (faq.length) {
      await db.faq.createMany({
        data: faq.map((f, i) => ({ trekId: item.id, question: f.question, answer: f.answer, sortOrder: i })),
      });
    }
  }

  if (existing && (existing.slug !== item.slug || existing.regionId !== item.regionId || existing.countryId !== item.countryId)) {
    const [oldCountry, oldRegion] = await Promise.all([
      existing.countryId ? db.country.findUnique({ where: { id: existing.countryId }, select: { slug: true } }) : null,
      existing.regionId ? db.region.findUnique({ where: { id: existing.regionId }, select: { slug: true } }) : null,
    ]);
    const from = publicPath(oldCountry?.slug, oldRegion?.slug, existing.slug);
    const to = publicPath(item.country?.slug, item.region?.slug, item.slug);
    if (from && to && from !== to) {
      await db.redirect.upsert({
        where: { fromPath: from },
        update: { toPath: to, statusCode: 301 },
        create: { fromPath: from, toPath: to, statusCode: 301 },
      });
      // Never leave a redirect pointing away from a live page
      await db.redirect.deleteMany({ where: { fromPath: to } });
    }
  }
}

/** Remove what hangs off a deleted trek so nothing is orphaned. */
export async function afterTrekDelete(existing, db = prisma) {
  await Promise.all([
    db.gallery.deleteMany({ where: { entityType: 'trek', entityId: existing.id } }),
    db.contentTranslation.deleteMany({ where: { entityType: 'trek', entityId: existing.id } }),
  ]);
}
