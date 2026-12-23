import { getChatbotConfig } from '../config.js';
import { createMemoryStore } from './memoryStore.js';
import { createPgvectorStore } from './pgvectorStore.js';

let store;

export function getVectorStore() {
  if (store) return store;
  const cfg = getChatbotConfig();
  store = cfg.vectorBackend === 'memory' ? createMemoryStore() : createPgvectorStore();
  return store;
}

export function resetVectorStoreSingleton() {
  store = undefined;
}

/** Legacy compatibility — similarity search used by older rag.js */
export async function similaritySearch(query, k = 4) {
  const { getEmbeddings } = await import('../embeddings.js');
  const embeddings = getEmbeddings();
  const vector = await embeddings.embedQuery(query);
  return getVectorStore().similaritySearch(vector, { k });
}
