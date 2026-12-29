import { prisma } from '../../../lib/prisma.js';
import { createId } from '../utils/id.js';
import { groupPages } from './types.js';

function toVectorLiteral(embedding) {
  return `[${embedding.join(',')}]`;
}

export function createPgvectorStore() {
  return {
    async upsertChunks(chunks) {
      let added = 0;
      let updated = 0;
      let deleted = 0;
      let unchanged = 0;

      const entityGroups = new Map();
      for (const c of chunks) {
        const key = `${c.entityType}:${c.entityId}`;
        if (!entityGroups.has(key)) entityGroups.set(key, []);
        entityGroups.get(key).push(c);
      }

      for (const [, group] of entityGroups) {
        const { entityType, entityId } = group[0];
        const existing = await prisma.knowledgeChunk.findMany({
          where: { entityType, entityId },
          select: { id: true, chunkIndex: true, contentHash: true },
        });
        const byIndex = new Map(existing.map((e) => [e.chunkIndex, e]));
        const keepIndexes = new Set();

        for (const c of group) {
          keepIndexes.add(c.chunkIndex);
          const prev = byIndex.get(c.chunkIndex);
          if (prev && prev.contentHash === c.contentHash) {
            unchanged += 1;
            continue;
          }
          const id = prev?.id || c.id || createId();
          const vec = toVectorLiteral(c.embedding);
          if (prev) {
            await prisma.$executeRawUnsafe(
              `UPDATE "KnowledgeChunk"
               SET title = $1, content = $2, "contentHash" = $3, metadata = $4::jsonb,
                   slug = $5, embedding = $6::vector, "updatedAt" = NOW()
               WHERE id = $7`,
              c.title,
              c.content,
              c.contentHash,
              JSON.stringify(c.metadata || {}),
              c.slug || null,
              vec,
              id
            );
            updated += 1;
          } else {
            await prisma.$executeRawUnsafe(
              `INSERT INTO "KnowledgeChunk"
                (id, "entityType", "entityId", slug, title, content, "contentHash", chunk_index, metadata, embedding, "createdAt", "updatedAt")
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::vector,NOW(),NOW())`,
              id,
              c.entityType,
              c.entityId,
              c.slug || null,
              c.title,
              c.content,
              c.contentHash,
              c.chunkIndex,
              JSON.stringify(c.metadata || {}),
              vec
            );
            added += 1;
          }
        }

        for (const e of existing) {
          if (!keepIndexes.has(e.chunkIndex)) {
            await prisma.knowledgeChunk.delete({ where: { id: e.id } });
            deleted += 1;
          }
        }
      }

      return { added, updated, deleted, unchanged };
    },

    async entityIds(entityTypes) {
      const rows = await prisma.knowledgeChunk.groupBy({
        by: ['entityType', 'entityId'],
        where: entityTypes?.length ? { entityType: { in: entityTypes } } : undefined,
      });
      return rows.map((r) => ({ entityType: r.entityType, entityId: r.entityId }));
    },

    /** One row per page: which pieces it has, to compare with the website and to list what is known. */
    async pages(entityTypes) {
      const rows = await prisma.knowledgeChunk.findMany({
        where: entityTypes?.length ? { entityType: { in: entityTypes } } : undefined,
        select: { entityType: true, entityId: true, title: true, slug: true, contentHash: true, metadata: true, updatedAt: true },
        orderBy: [{ entityType: 'asc' }, { entityId: 'asc' }, { chunkIndex: 'asc' }],
      });
      return groupPages(rows);
    },

    async pageChunks(entityType, entityId) {
      return prisma.knowledgeChunk.findMany({ where: { entityType, entityId }, select: { id: true, title: true, content: true, metadata: true }, orderBy: { chunkIndex: 'asc' } });
    },

    async deleteByEntity(entityType, entityId) {
      const res = await prisma.knowledgeChunk.deleteMany({ where: { entityType, entityId } });
      return res.count;
    },

    async similaritySearch(embedding, { k = 20, trekSlug, entityTypes } = {}) {
      const vec = toVectorLiteral(embedding);
      const params = [vec, k];
      const filters = [];
      if (trekSlug) {
        params.push(trekSlug);
        filters.push(`(slug = $${params.length} OR "entityType" <> 'trek')`);
      }
      if (entityTypes?.length) {
        params.push(entityTypes);
        filters.push(`"entityType" = ANY($${params.length})`);
      }
      const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
      const rows = await prisma.$queryRawUnsafe(
        `SELECT id, "entityType", "entityId", slug, title, content, "contentHash",
                chunk_index AS "chunkIndex", metadata,
                1 - (embedding <=> $1::vector) AS score
         FROM "KnowledgeChunk"
         ${where}
         ORDER BY embedding <=> $1::vector
         LIMIT $2`,
        ...params
      );
      return rows.map((r) => ({
        ...r,
        metadata: typeof r.metadata === 'string' ? JSON.parse(r.metadata) : r.metadata || {},
        score: Number(r.score),
      }));
    },

    async keywordSearch(query, { k = 20, trekSlug, entityTypes } = {}) {
      const params = [query, k];
      const filters = [`tsv @@ websearch_to_tsquery('english', $1)`];
      if (trekSlug) {
        params.push(trekSlug);
        filters.push(`(slug = $${params.length} OR "entityType" <> 'trek')`);
      }
      if (entityTypes?.length) {
        params.push(entityTypes);
        filters.push(`"entityType" = ANY($${params.length})`);
      }
      const rows = await prisma.$queryRawUnsafe(
        `SELECT id, "entityType", "entityId", slug, title, content, "contentHash",
                chunk_index AS "chunkIndex", metadata,
                ts_rank_cd(tsv, websearch_to_tsquery('english', $1)) AS score
         FROM "KnowledgeChunk"
         WHERE ${filters.join(' AND ')}
         ORDER BY score DESC
         LIMIT $2`,
        ...params
      );
      return rows.map((r) => ({
        ...r,
        metadata: typeof r.metadata === 'string' ? JSON.parse(r.metadata) : r.metadata || {},
        score: Number(r.score),
      }));
    },

    async stats() {
      const total = await prisma.knowledgeChunk.count();
      const grouped = await prisma.knowledgeChunk.groupBy({
        by: ['entityType'],
        _count: { _all: true },
      });
      const byEntityType = {};
      for (const g of grouped) byEntityType[g.entityType] = g._count._all;
      return { total, byEntityType };
    },
  };
}
