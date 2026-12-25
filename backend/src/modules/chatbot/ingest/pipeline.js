import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { prisma } from '../../../lib/prisma.js';
import { getChatbotConfig } from '../config.js';
import { embedBatch } from '../embeddings.js';
import { getVectorStore } from '../stores/index.js';
import { clearAnswerCache } from '../cache.js';
import { createId, hashText } from '../utils/id.js';
import { loadAllSourceDocs, entryToDoc } from './loaders.js';

const TYPE_LABEL = {
  trek: 'Trek',
  tour: 'Tour',
  country: 'Country',
  region: 'Region',
  company: 'Company',
  blog: 'Blog post',
  travelInfo: 'Travel info',
  style: 'Travel style',
  gear: 'Rental gear',
  custom: 'Team answer (verified by Yatra Himalaya staff)',
};

function withContextHeader(doc) {
  const header = `${TYPE_LABEL[doc.entityType] || doc.entityType}: ${doc.title}${
    doc.section && doc.entityType !== 'custom' ? ` | Section: ${doc.section}` : ''
  }`;
  return `${header}\n${doc.pageContent}`;
}

/** Split documents into chunks, embed them and write them to the vector store. */
export async function indexDocs(docs, { store = getVectorStore() } = {}) {
  const cfg = getChatbotConfig();
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: cfg.chunkSize,
    chunkOverlap: cfg.chunkOverlap,
  });

  const prepared = [];
  const indexByEntity = new Map();
  for (const doc of docs) {
    const pieces = await splitter.splitText(withContextHeader(doc));
    const entityKey = `${doc.entityType}:${doc.entityId}`;
    for (const content of pieces) {
      const chunkIndex = indexByEntity.get(entityKey) || 0;
      indexByEntity.set(entityKey, chunkIndex + 1);
      prepared.push({
        id: createId(),
        entityType: doc.entityType,
        entityId: doc.entityId,
        slug: doc.slug,
        title: doc.title,
        content,
        contentHash: hashText(`${doc.section || ''}\n${content}`),
        chunkIndex,
        metadata: {
          section: doc.section,
          href: doc.href,
          trekSlug: doc.entityType === 'trek' ? doc.slug : undefined,
        },
        _raw: content,
      });
    }
  }

  const vectors = await embedBatch(
    prepared.map((p) => p._raw),
    32
  );
  const chunks = prepared.map((p, i) => {
    const { _raw, ...rest } = p;
    return { ...rest, embedding: vectors[i] };
  });
  const summary = await store.upsertChunks(chunks);
  return { chunks: chunks.length, ...summary };
}

/**
 * Remove chunks of kinds we just reloaded whose item no longer exists (deleted, hidden or unpublished),
 * so the assistant stops answering from content that is no longer on the website.
 */
export async function pruneMissing(docs, types, { store = getVectorStore() } = {}) {
  const keep = new Set(docs.map((d) => `${d.entityType}:${d.entityId}`));
  const existing = await store.entityIds(types);
  let removed = 0;
  for (const { entityType, entityId } of existing) {
    if (!keep.has(`${entityType}:${entityId}`)) {
      await store.deleteByEntity(entityType, entityId);
      removed += 1;
    }
  }
  return removed;
}

/** Remember when each kind of content was last read, so the admin page can say what has changed since. */
export async function recordSync(types, db = prisma, now = () => new Date()) {
  const existing = await db.companySettings.findUnique({ where: { id: 'company' } });
  if (!existing) return;
  const features = existing.features && typeof existing.features === 'object' && !Array.isArray(existing.features) ? { ...existing.features } : {};
  const sync = features.chatbotSync && typeof features.chatbotSync === 'object' ? { ...features.chatbotSync } : {};
  const stamp = now().toISOString();
  for (const t of types) sync[t] = stamp;
  features.chatbotSync = sync;
  await db.companySettings.update({ where: { id: 'company' }, data: { features } });
}

export async function ingestKnowledge({ entityTypes } = {}) {
  const { docs, types } = await loadAllSourceDocs({ entityTypes });
  const summary = await indexDocs(docs);
  const removed = await pruneMissing(docs, types);
  await recordSync(types);
  clearAnswerCache();
  const result = { ...summary, deleted: (summary.deleted || 0) + removed, types };
  console.log('[ingest]', result);
  return result;
}

/** Make one team answer searchable right away (or stop using it when it is switched off). */
export async function syncTeamAnswer(entry) {
  const store = getVectorStore();
  if (!entry.active) await store.deleteByEntity('custom', entry.id);
  else await indexDocs([entryToDoc(entry)], { store });
  clearAnswerCache();
}

export async function removeTeamAnswer(id) {
  await getVectorStore().deleteByEntity('custom', id);
  clearAnswerCache();
}

/** Re-ingest a single kind of content */
export async function ingestTrekById() {
  return ingestKnowledge({ entityTypes: ['trek'] });
}
