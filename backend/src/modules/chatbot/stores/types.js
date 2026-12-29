/**
 * @typedef {object} KnowledgeChunkRecord
 * @property {string} id
 * @property {string} entityType
 * @property {string} entityId
 * @property {string|null} [slug]
 * @property {string} title
 * @property {string} content
 * @property {string} contentHash
 * @property {number} chunkIndex
 * @property {object} metadata
 * @property {number[]} embedding
 */

/**
 * VectorStore interface (implemented by pgvectorStore and memoryStore).
 * @typedef {object} VectorStore
 * @property {(chunks: KnowledgeChunkRecord[]) => Promise<{ added: number, updated: number, deleted: number, unchanged: number }>} upsertChunks
 * @property {(entityTypes?: string[]) => Promise<Array<{ entityType: string, entityId: string }>>} entityIds
 * @property {(entityTypes?: string[]) => Promise<object[]>} pages one entry per page, with its hashes in order
 * @property {(entityType: string, entityId: string) => Promise<object[]>} pageChunks
 * @property {(entityType: string, entityId: string) => Promise<number>} deleteByEntity
 * @property {(embedding: number[], opts?: { k?: number, trekSlug?: string, entityTypes?: string[] }) => Promise<Array<KnowledgeChunkRecord & { score: number }>>} similaritySearch
 * @property {(query: string, opts?: { k?: number, trekSlug?: string, entityTypes?: string[] }) => Promise<Array<KnowledgeChunkRecord & { score: number }>>} keywordSearch
 * @property {() => Promise<{ total: number, byEntityType: Record<string, number> }>} stats
 */


/** Groups pieces by the page they came from. Pieces of a page must be in order, because their hashes are compared in order. */
export function groupPages(rows) {
  const pages = new Map();
  for (const r of rows) {
    const key = `${r.entityType}:${r.entityId}`;
    const page = pages.get(key) || { entityType: r.entityType, entityId: r.entityId, title: r.title, slug: r.slug || null, href: r.metadata?.href || null, hashes: [], updatedAt: null };
    page.hashes.push(r.contentHash);
    if (r.updatedAt && (!page.updatedAt || r.updatedAt > page.updatedAt)) page.updatedAt = r.updatedAt;
    pages.set(key, page);
  }
  return [...pages.values()].sort((a, b) => a.entityType.localeCompare(b.entityType) || a.title.localeCompare(b.title));
}
