import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';

const fail = (field, message, status = 400) => {
  throw new AppError(message, status, { fields: { [field]: message } });
};

const RELATED = [
  ['relatedTrekIds', 'trek', 'trek'],
  ['relatedRegionIds', 'region', 'region'],
  ['relatedCountryIds', 'country', 'country'],
];

/** Database rules for blog writes: friendly slug conflicts and real related-content ids. */
export async function beforeBlogSave(data, existing, _req, db = prisma) {
  if (data.slug && (!existing || existing.slug !== data.slug)) {
    const clash = await db.blog.findFirst({
      where: { slug: data.slug, ...(existing ? { NOT: { id: existing.id } } : {}) },
      select: { title: true },
    });
    if (clash) fail('slug', `The URL slug "${data.slug}" is already used by "${clash.title}". Choose a different slug.`, 409);
  }

  for (const [field, model, label] of RELATED) {
    const ids = data[field];
    if (!ids?.length) continue;
    const found = await db[model].findMany({ where: { id: { in: ids } }, select: { id: true } });
    if (found.length !== ids.length) fail(field, `One of the selected ${label}s no longer exists. Remove it and try again.`);
  }
}

/** Remove the post's photo gallery so it does not linger as an orphan. */
export async function afterBlogDelete(existing, db = prisma) {
  await db.gallery.deleteMany({ where: { entityType: 'blog', entityId: existing.id } });
}
