import fs from 'fs/promises';
import path from 'path';
import { getChatbotConfig } from '../config.js';
import { groupPages } from './types.js';

function cosine(a, b) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const denom = Math.sqrt(na) * Math.sqrt(nb);
  return denom ? dot / denom : 0;
}

function filePath() {
  return path.join(getChatbotConfig().vectorDir, 'memory-chunks.json');
}

async function loadAll() {
  try {
    const raw = await fs.readFile(filePath(), 'utf8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

async function saveAll(rows) {
  const file = filePath();
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(rows));
}

export function createMemoryStore() {
  return {
    async upsertChunks(chunks) {
      const rows = await loadAll();
      const byKey = new Map(rows.map((r) => [`${r.entityType}:${r.entityId}:${r.chunkIndex}`, r]));
      let added = 0;
      let updated = 0;
      let unchanged = 0;
      const keepKeys = new Set();

      for (const c of chunks) {
        const key = `${c.entityType}:${c.entityId}:${c.chunkIndex}`;
        keepKeys.add(key);
        const prev = byKey.get(key);
        if (!prev) {
          byKey.set(key, c);
          added += 1;
        } else if (prev.contentHash !== c.contentHash) {
          byKey.set(key, c);
          updated += 1;
        } else {
          unchanged += 1;
        }
      }

      const entityIds = new Set(chunks.map((c) => `${c.entityType}:${c.entityId}`));
      let deleted = 0;
      for (const [key, row] of [...byKey.entries()]) {
        const ek = `${row.entityType}:${row.entityId}`;
        if (entityIds.has(ek) && !keepKeys.has(key)) {
          byKey.delete(key);
          deleted += 1;
        }
      }

      await saveAll([...byKey.values()]);
      return { added, updated, deleted, unchanged };
    },

    async entityIds(entityTypes) {
      const rows = await loadAll();
      const seen = new Map();
      for (const r of rows) {
        if (entityTypes?.length && !entityTypes.includes(r.entityType)) continue;
        seen.set(`${r.entityType}:${r.entityId}`, { entityType: r.entityType, entityId: r.entityId });
      }
      return [...seen.values()];
    },

    async pages(entityTypes) {
      const rows = await loadAll();
      return groupPages(rows.filter((r) => !entityTypes?.length || entityTypes.includes(r.entityType)).sort((a, b) => a.chunkIndex - b.chunkIndex));
    },

    async pageChunks(entityType, entityId) {
      const rows = await loadAll();
      return rows.filter((r) => r.entityType === entityType && r.entityId === entityId).sort((a, b) => a.chunkIndex - b.chunkIndex);
    },

    async deleteByEntity(entityType, entityId) {
      const rows = await loadAll();
      const next = rows.filter((r) => !(r.entityType === entityType && r.entityId === entityId));
      const deleted = rows.length - next.length;
      await saveAll(next);
      return deleted;
    },

    async similaritySearch(embedding, { k = 20, trekSlug, entityTypes } = {}) {
      let rows = await loadAll();
      if (trekSlug) rows = rows.filter((r) => r.slug === trekSlug || r.metadata?.trekSlug === trekSlug || r.entityType !== 'trek');
      if (entityTypes?.length) rows = rows.filter((r) => entityTypes.includes(r.entityType));
      return rows
        .map((r) => ({ ...r, score: cosine(embedding, r.embedding || []) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, k);
    },

    async keywordSearch(query, { k = 20, trekSlug, entityTypes } = {}) {
      const terms = String(query).toLowerCase().split(/\W+/).filter((t) => t.length > 2);
      let rows = await loadAll();
      if (trekSlug) rows = rows.filter((r) => r.slug === trekSlug || r.entityType !== 'trek');
      if (entityTypes?.length) rows = rows.filter((r) => entityTypes.includes(r.entityType));
      return rows
        .map((r) => {
          const text = `${r.title} ${r.content}`.toLowerCase();
          const hits = terms.reduce((n, t) => n + (text.includes(t) ? 1 : 0), 0);
          return { ...r, score: hits / Math.max(terms.length, 1) };
        })
        .filter((r) => r.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, k);
    },

    async stats() {
      const rows = await loadAll();
      const byEntityType = {};
      for (const r of rows) byEntityType[r.entityType] = (byEntityType[r.entityType] || 0) + 1;
      return { total: rows.length, byEntityType };
    },
  };
}
