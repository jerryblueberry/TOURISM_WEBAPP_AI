import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { prisma } from '../../../lib/prisma.js';
import { getChatbotConfig } from '../config.js';
import { embedBatch } from '../embeddings.js';
import { getVectorStore } from '../stores/index.js';
import { groupPages } from '../stores/types.js';
import { flagAnswers } from '../knowledge/checks.js';
import { clearAnswerCache } from '../cache.js';
import { createId, hashText } from '../utils/id.js';
import { ALL_ENTITY_TYPES, loadAllSourceDocs, entryToDoc } from './loaders.js';
import { clearPlaces } from '../retrieval/places.js';

/** Raise this when a release changes what is read or how it is written down. The website is then re-read once. */
export const KNOWLEDGE_VERSION = 2;

const TYPE_LABEL = {
  trek: 'Trek',
  tour: 'Tour',
  country: 'Country',
  region: 'Region',
  company: 'Company',
  page: 'Company page',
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

/** Split documents into the pieces that are stored, without embedding them yet. */
export async function prepareChunks(docs) {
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
      });
    }
  }
  return prepared;
}

async function storeChunks(prepared, store) {
  const vectors = await embedBatch(
    prepared.map((p) => p.content),
    32
  );
  const chunks = prepared.map((p, i) => ({ ...p, embedding: vectors[i] }));
  const summary = await store.upsertChunks(chunks);
  return { chunks: chunks.length, ...summary };
}

/** Embed documents and write them to the vector store. */
export async function indexDocs(docs, { store = getVectorStore() } = {}) {
  return storeChunks(await prepareChunks(docs), store);
}

/** What is on the website now against what is stored: [{ entityType, entityId, title, href, change }]. */
export async function comparePages(prepared, types, { store = getVectorStore() } = {}) {
  const site = new Map(groupPages(prepared).map((p) => [`${p.entityType}:${p.entityId}`, p]));
  const stored = new Map((await store.pages(types)).map((p) => [`${p.entityType}:${p.entityId}`, p]));
  const out = [];
  const add = (p, change) => out.push({ entityType: p.entityType, entityId: p.entityId, title: p.title, slug: p.slug, href: p.href, change });
  for (const [key, p] of site) {
    const before = stored.get(key);
    if (!before) add(p, 'new');
    else if (before.hashes.join() !== p.hashes.join()) add(p, 'edited');
  }
  for (const [key, p] of stored) if (!site.has(key)) add(p, 'removed');
  return out;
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
  if (ALL_ENTITY_TYPES.every((t) => types.includes(t))) features.chatbotKnowledgeVersion = KNOWLEDGE_VERSION;
  await db.companySettings.update({ where: { id: 'company' }, data: { features } });
}

/** True after a release that changed what the assistant reads, until the website has been read again. */
export async function knowledgeOutdated(db = prisma) {
  const company = await db.companySettings.findUnique({ where: { id: 'company' }, select: { features: true } });
  return Boolean(company) && company.features?.chatbotKnowledgeVersion !== KNOWLEDGE_VERSION;
}

/** `entityId` limits the read to one page. Only pages that changed are learned again. */
export async function ingestKnowledge({ entityTypes, entityId } = {}) {
  const store = getVectorStore();
  const loaded = await loadAllSourceDocs({ entityTypes });
  const { types } = loaded;
  const docs = entityId ? loaded.docs.filter((d) => d.entityId === entityId) : loaded.docs;
  // After a release everything can look different, although nobody edited a page.
  const newFormat = await knowledgeOutdated().catch(() => false);

  const prepared = await prepareChunks(docs);
  const changes = (await comparePages(prepared, types, { store })).filter((c) => !entityId || c.entityId === entityId);
  const changed = new Set(changes.map((c) => `${c.entityType}:${c.entityId}`));
  const summary = await storeChunks(prepared.filter((p) => changed.has(`${p.entityType}:${p.entityId}`)), store);
  for (const c of changes) if (c.change === 'removed') await store.deleteByEntity(c.entityType, c.entityId);

  if (!entityId) await recordSync(types);
  if (!newFormat) await flagAnswers(changes).catch((err) => console.error('[ingest] could not mark answers to check:', err.message));
  if (changes.length) {
    clearAnswerCache();
    clearPlaces();
  }
  const result = { ...summary, chunks: prepared.length, types, changes: changes.filter((c) => c.entityType !== 'custom') };
  console.log('[ingest]', { chunks: result.chunks, types: types.length, changed: changes.map((c) => `${c.change} ${c.entityType}: ${c.title}`) });
  return result;
}

/** What an update would change, without changing anything. */
export async function pendingChanges({ entityTypes } = {}) {
  const { docs, types } = await loadAllSourceDocs({ entityTypes: entityTypes || ALL_ENTITY_TYPES.filter((t) => t !== 'custom') });
  return comparePages(await prepareChunks(docs), types);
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
