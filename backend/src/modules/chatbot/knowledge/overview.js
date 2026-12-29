import { KNOWLEDGE_SOURCES } from '@tourism/shared';
import { prisma } from '../../../lib/prisma.js';
import { getVectorStore } from '../stores/index.js';
import { COMPANY_PAGES } from '../ingest/companyPages.js';

/** What can be read per kind of content: a Prisma delegate name and the filter for "live on the website". */
const SOURCE_QUERIES = {
  trek: { model: 'trek', where: { visible: true, deletedAt: null } },
  region: { model: 'region', where: { visible: true } },
  country: { model: 'country', where: { visible: true } },
  tour: { model: 'tour', where: { visible: true } },
  blog: { model: 'blog', where: { visible: true, status: 'PUBLISHED' } },
  travelInfo: { model: 'travelInfo', where: { visible: true, status: 'PUBLISHED' } },
  style: { model: 'travelStyle', where: { visible: true, status: 'PUBLISHED' } },
  gear: { model: 'gearItem', where: { visible: true, status: 'PUBLISHED' } },
};

/**
 * One row per kind of content the assistant reads: how many items are live on the website, how many
 * chunks of it are indexed, when it was last read and how many items changed since.
 */
export async function getKnowledgeOverview({ db = prisma, store = getVectorStore() } = {}) {
  const [stats, company] = await Promise.all([
    store.stats().catch(() => ({ total: 0, byEntityType: {} })),
    db.companySettings.findUnique({ where: { id: 'company' } }),
  ]);
  const sync = company?.features?.chatbotSync && typeof company.features.chatbotSync === 'object' ? company.features.chatbotSync : {};

  const sources = [];
  for (const src of KNOWLEDGE_SOURCES) {
    const chunks = stats.byEntityType?.[src.id] || 0;
    const lastSyncAt = sync[src.id] || null;
    let onSite = 0;
    let changed = 0;
    const q = SOURCE_QUERIES[src.id];
    if (q) {
      onSite = await db[q.model].count({ where: q.where });
      changed = lastSyncAt
        ? await db[q.model].count({ where: { ...q.where, updatedAt: { gt: new Date(lastSyncAt) } } })
        : onSite;
    } else if (src.id === 'page') {
      // These only change with a new release, which reads them again by itself.
      onSite = COMPANY_PAGES.length;
      changed = lastSyncAt ? 0 : onSite;
    } else if (src.id === 'company') {
      onSite = company ? 1 : 0;
      // Company settings also change when unrelated settings are saved (and when a sync is recorded), so
      // "changed" would always be true. It is refreshed with every update and nightly instead.
      changed = company && !lastSyncAt ? 1 : 0;
    }
    sources.push({ ...src, onSite, chunks, lastSyncAt, changed });
  }

  const [answersTotal, answersActive] = await Promise.all([
    db.knowledgeEntry.count(),
    db.knowledgeEntry.count({ where: { active: true } }),
  ]);

  return {
    sources,
    totalChunks: stats.total || 0,
    teamAnswers: { total: answersTotal, active: answersActive, chunks: stats.byEntityType?.custom || 0 },
    lastSyncAt: Object.values(sync).sort().pop() || null,
  };
}
