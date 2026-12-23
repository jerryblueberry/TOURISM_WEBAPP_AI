/**
 * Compatibility shim — prefer stores/index.js.
 * Production uses pgvector; memory backend remains for tests.
 */
export { getVectorStore, similaritySearch, resetVectorStoreSingleton } from './stores/index.js';

/** @deprecated Use getVectorStore().upsertChunks after embed */
export async function rebuildVectorStore() {
  throw new Error('rebuildVectorStore is deprecated — use ingestKnowledge()');
}
