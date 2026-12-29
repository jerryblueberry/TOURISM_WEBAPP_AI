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
 * @property {(entityType: string, entityId: string) => Promise<number>} deleteByEntity
 * @property {(embedding: number[], opts?: { k?: number, trekSlug?: string, entityTypes?: string[] }) => Promise<Array<KnowledgeChunkRecord & { score: number }>>} similaritySearch
 * @property {(query: string, opts?: { k?: number, trekSlug?: string, entityTypes?: string[] }) => Promise<Array<KnowledgeChunkRecord & { score: number }>>} keywordSearch
 * @property {(slug: string, sections: string[], limit?: number) => Promise<KnowledgeChunkRecord[]>} sectionChunks
 * @property {() => Promise<{ total: number, byEntityType: Record<string, number> }>} stats
 */

export {};
