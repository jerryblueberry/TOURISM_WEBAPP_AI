import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';

/**
 * The admin table shows one line of summary text. Read that key only, so a list of
 * regions does not pull every geography, gallery note, and long-form section from Postgres.
 */
export async function hydrateAdminRegionList(rows) {
  if (!rows.length) return rows;
  const ids = rows.map((row) => row.id);
  const texts = await prisma.$queryRaw`
    SELECT id, COALESCE(content->>'shortDescription', '') AS "shortDescription"
    FROM "Region"
    WHERE id IN (${Prisma.join(ids)})
  `;
  const byId = new Map(texts.map((row) => [row.id, row.shortDescription || '']));
  return rows.map((row) => ({
    ...row,
    content: { shortDescription: byId.get(row.id) || '' },
  }));
}
