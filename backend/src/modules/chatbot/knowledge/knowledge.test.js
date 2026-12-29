import { describe, it, expect, vi } from 'vitest';
import { validateKnowledgeEntry, KNOWLEDGE_SOURCES, UNANSWERED_PREFIX } from '@tourism/shared';
import { createEntry, updateEntry, deleteEntry } from './entries.js';
import { groupReviewRows, listReviewQuestions, normaliseQuestion, resolveReview } from './review.js';
import { getKnowledgeOverview } from './overview.js';
import { ALL_ENTITY_TYPES, flattenText, entryToDoc } from '../ingest/loaders.js';
import { comparePages, knowledgeOutdated, recordSync } from '../ingest/pipeline.js';
import { flagAnswers } from './checks.js';
import { groupPages } from '../stores/types.js';

describe('validateKnowledgeEntry', () => {
  it('accepts a good answer and tidies it', () => {
    const { value, errors } = validateKnowledgeEntry({ question: '  How do  I pay?  ', answer: 'A 30% deposit holds your place; the rest is due 30 days before.', category: 'Booking & payments', href: '/about/terms' });
    expect(errors).toBeUndefined();
    expect(value).toEqual({
      question: 'How do I pay?',
      answer: 'A 30% deposit holds your place; the rest is due 30 days before.',
      category: 'Booking & payments',
      href: '/about/terms',
      active: true,
    });
  });
  it('explains what is wrong in plain English', () => {
    const { errors } = validateKnowledgeEntry({ question: 'Hi', answer: 'ok', category: 'Nope', href: 'javascript:alert(1)' });
    expect(Object.keys(errors).sort()).toEqual(['answer', 'category', 'href', 'question']);
    expect(errors.href).toMatch(/https/);
  });
  it('allows partial updates', () => {
    expect(validateKnowledgeEntry({ active: false }, { partial: true }).value).toEqual({ active: false });
    expect(validateKnowledgeEntry({ answer: 'x' }, { partial: true }).errors.answer).toBeTruthy();
  });
  it('treats an empty link as none', () => {
    expect(validateKnowledgeEntry({ question: 'Do you offer airport pickup?', answer: 'Yes, from Kathmandu airport.', href: '' }).value.href).toBeNull();
  });
});

describe('team answers', () => {
  const entry = { id: 'e1', question: 'Do you offer airport pickup?', answer: 'Yes, we collect you from Kathmandu airport.', category: 'General', href: null, active: true };
  const makeDb = (over = {}) => ({
    knowledgeEntry: {
      findFirst: vi.fn(async () => null),
      findUnique: vi.fn(async () => entry),
      create: vi.fn(async ({ data }) => ({ id: 'e1', ...data })),
      update: vi.fn(async ({ data }) => ({ ...entry, ...data })),
      delete: vi.fn(async () => entry),
      ...over,
    },
  });
  const makeIndex = () => ({ sync: vi.fn(async () => {}), remove: vi.fn(async () => {}) });

  it('creating an answer makes it searchable straight away', async () => {
    const index = makeIndex();
    const created = await createEntry({ question: entry.question, answer: entry.answer }, { db: makeDb(), index });
    expect(created.question).toBe(entry.question);
    expect(index.sync).toHaveBeenCalledWith(expect.objectContaining({ id: 'e1' }));
  });
  it('rejects invalid input and duplicates without touching the index', async () => {
    const index = makeIndex();
    await expect(createEntry({ question: 'x', answer: 'y' }, { db: makeDb(), index })).rejects.toMatchObject({ status: 400 });
    await expect(createEntry({ question: entry.question, answer: entry.answer }, { db: makeDb({ findFirst: vi.fn(async () => entry) }), index })).rejects.toMatchObject({
      status: 400,
      details: { fields: { question: expect.stringMatching(/already/) } },
    });
    expect(index.sync).not.toHaveBeenCalled();
  });
  it('switching an answer off re-syncs it so it stops being used', async () => {
    const index = makeIndex();
    const updated = await updateEntry('e1', { active: false }, { db: makeDb(), index });
    expect(updated.active).toBe(false);
    expect(index.sync).toHaveBeenCalledWith(expect.objectContaining({ active: false }));
  });
  it('deleting removes it from the index and 404s when unknown', async () => {
    const index = makeIndex();
    await deleteEntry('e1', { db: makeDb(), index });
    expect(index.remove).toHaveBeenCalledWith('e1');
    await expect(deleteEntry('nope', { db: makeDb({ findUnique: vi.fn(async () => null) }), index })).rejects.toMatchObject({ status: 404 });
  });
  it('is indexed as a "custom" document that carries the question and answer', () => {
    const doc = entryToDoc({ ...entry, href: '/contact' });
    expect(doc).toMatchObject({ entityType: 'custom', entityId: 'e1', title: entry.question, href: '/contact' });
    expect(doc.pageContent).toBe(`Q: ${entry.question}\nA: ${entry.answer}`);
  });
});

describe('flattenText', () => {
  it('keeps real content and drops images, links and ids', () => {
    const lines = flattenText({
      title: 'Visa on arrival',
      heroImage: 'https://cdn/x.jpg',
      id: 'abc',
      links: [{ label: 'Apply', url: 'https://x' }],
      importantNotes: ['Bring two photos', '/relative/path'],
      sections: [{ heading: 'Fees', body: 'USD 30 for 15 days' }],
      seoTitle: 'ignore me',
    });
    expect(lines).toEqual(['Title: Visa on arrival', 'Label: Apply', 'Important Notes: Bring two photos', 'Heading: Fees', 'Body: USD 30 for 15 days']);
  });
  it('handles empty and odd values', () => {
    expect(flattenText(null)).toEqual([]);
    expect(flattenText({ a: 5, b: false, c: '' })).toEqual(['A: 5', 'B: false']);
  });
});

describe('review queue', () => {
  const at = (n) => new Date(2026, 11, n);
  it('normalises questions for grouping', () => {
    expect(normaliseQuestion('  Is there WiFi on the trek?? ')).toBe('is there wifi on the trek');
  });
  it('groups repeats, keeps the strongest reason and puts urgent ones first', () => {
    const groups = groupReviewRows([
      { messageId: 'a', question: 'Do you have wifi?', answer: 'x', reason: 'low_confidence', at: at(1) },
      { messageId: 'b', question: 'do you have wifi', answer: 'y', reason: 'unanswered', at: at(2) },
      { messageId: 'c', question: 'Is it safe?', answer: 'z', reason: 'not_helpful', at: at(1) },
      { messageId: 'd', question: 'Cheapest trek?', answer: 'w', reason: 'low_confidence', at: at(3) },
      { messageId: 'e', question: 'hi', answer: 'I don\'t have that detail', reason: 'unanswered', at: at(3) },
    ]);
    expect(groups.map((g) => g.question)).toEqual(['Is it safe?', 'do you have wifi', 'Cheapest trek?']);
    expect(groups[1]).toMatchObject({ count: 2, reason: 'unanswered', messageIds: ['a', 'b'], answer: 'y' });
  });

  it('lists weak answers with the question that came before, skipping handled and booking ones', async () => {
    const msgs = [
      { id: 'm1', sessionId: 's1', role: 'assistant', content: `${UNANSWERED_PREFIX} in my notes`, meta: {}, createdAt: at(5) },
      { id: 'm2', sessionId: 's1', role: 'assistant', content: 'Maybe.', meta: { confidence: 'low', review: 'dismissed' }, createdAt: at(4) },
      { id: 'm3', sessionId: 's2', role: 'assistant', content: 'Book here', meta: { confidence: 'low', agent: { intent: 'appointment' } }, createdAt: at(4) },
    ];
    const db = {
      chatMessage: {
        findMany: vi.fn(async () => msgs),
        findFirst: vi.fn(async ({ where }) => (where.role === 'user' ? { content: 'Is there wifi?' } : null)),
      },
      chatFeedback: { findMany: vi.fn(async () => []) },
    };
    const items = await listReviewQuestions({ db, now: () => at(10) });
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ question: 'Is there wifi?', reason: 'unanswered', count: 1, messageIds: ['m1'] });
  });

  it('turns a thumbs-down into a review item for the answer it was about', async () => {
    const db = {
      chatMessage: {
        findMany: vi.fn(async () => []),
        findFirst: vi.fn(async ({ where }) =>
          where.role === 'assistant'
            ? { id: 'm9', sessionId: 's3', content: 'Some answer', meta: {}, createdAt: at(6) }
            : { content: 'Can kids do ABC?' },
        ),
      },
      chatFeedback: { findMany: vi.fn(async () => [{ sessionId: 's3', rating: -1, createdAt: at(6) }]) },
    };
    const items = await listReviewQuestions({ db, now: () => at(10) });
    expect(items[0]).toMatchObject({ question: 'Can kids do ABC?', reason: 'not_helpful' });
  });

  it('marks handled questions so they disappear', async () => {
    const update = vi.fn(async () => ({}));
    const db = { chatMessage: { findMany: vi.fn(async () => [{ id: 'm1', meta: { confidence: 'low' } }]), update } };
    expect(await resolveReview(['m1', 'm1'], 'answered', db)).toBe(1);
    expect(update).toHaveBeenCalledWith({ where: { id: 'm1' }, data: { meta: { confidence: 'low', review: 'answered' } } });
  });
});

describe('knowledge overview', () => {
  it('reports each source with counts and what changed since it was last read', async () => {
    const count = vi.fn(async ({ where }) => (where.updatedAt ? 2 : 11));
    const model = () => ({ count });
    const db = {
      trek: model(),
      region: model(),
      country: model(),
      tour: model(),
      blog: model(),
      travelInfo: model(),
      travelStyle: model(),
      gearItem: model(),
      knowledgeEntry: { count: vi.fn(async ({ where } = {}) => (where?.active ? 3 : 4)) },
      companySettings: {
        findUnique: vi.fn(async () => ({ updatedAt: new Date('2026-12-01'), features: { chatbotSync: { trek: '2026-12-20T00:00:00.000Z', company: '2026-12-20T00:00:00.000Z' } } })),
      },
    };
    const store = { stats: async () => ({ total: 90, byEntityType: { trek: 70, custom: 3 } }) };
    const out = await getKnowledgeOverview({ db, store });
    expect(out.sources).toHaveLength(KNOWLEDGE_SOURCES.length);
    const trek = out.sources.find((s) => s.id === 'trek');
    expect(trek).toMatchObject({ onSite: 11, chunks: 70, changed: 2, lastSyncAt: '2026-12-20T00:00:00.000Z' });
    // never read yet: everything counts as new
    expect(out.sources.find((s) => s.id === 'blog')).toMatchObject({ onSite: 11, changed: 11, lastSyncAt: null });
    expect(out.sources.find((s) => s.id === 'company').changed).toBe(0);
    expect(out.teamAnswers).toEqual({ total: 4, active: 3, chunks: 3 });
    expect(out.totalChunks).toBe(90);
  });
});

describe('keeping the index in step with the website', () => {
  it('asks for one full read after a release that changes what is read', async () => {
    const db = { companySettings: { findUnique: vi.fn(async () => ({ features: {} })), update: vi.fn(async () => ({})) } };
    expect(await knowledgeOutdated(db)).toBe(true);
    await recordSync(['trek'], db);
    expect(db.companySettings.update.mock.calls[0][0].data.features.chatbotKnowledgeVersion).toBeUndefined();
    await recordSync(ALL_ENTITY_TYPES, db);
    const { features } = db.companySettings.update.mock.calls[1][0].data;
    db.companySettings.findUnique = vi.fn(async () => ({ features }));
    expect(await knowledgeOutdated(db)).toBe(false);
  });

  it('names the pages that are new, edited or removed, and skips the rest', async () => {
    const piece = (entityId, contentHash, title = entityId) => ({ entityType: 'trek', entityId, title, contentHash, metadata: { href: `/treks/${entityId}` } });
    const store = {
      pages: vi.fn(async () => [
        { entityType: 'trek', entityId: 'same', title: 'same', hashes: ['a', 'b'] },
        { entityType: 'trek', entityId: 'edited', title: 'edited', hashes: ['a'] },
        { entityType: 'trek', entityId: 'gone', title: 'gone', hashes: ['a'] },
      ]),
    };
    const changes = await comparePages([piece('same', 'a'), piece('same', 'b'), piece('edited', 'z'), piece('fresh', 'a')], ['trek'], { store });
    expect(store.pages).toHaveBeenCalledWith(['trek']);
    expect(changes.map((c) => [c.entityId, c.change])).toEqual([['edited', 'edited'], ['fresh', 'new'], ['gone', 'removed']]);
    expect(changes[1].href).toBe('/treks/fresh');
  });

  it('keeps the pieces of a page in order when their titles differ', () => {
    const rows = [{ title: 'Yatra Himalaya: contact', contentHash: '1' }, { title: 'About', contentHash: '2' }].map((r) => ({ ...r, entityType: 'company', entityId: 'company' }));
    expect(groupPages(rows)).toEqual([expect.objectContaining({ title: 'Yatra Himalaya: contact', hashes: ['1', '2'] })]);
  });

  it('marks only the team answers about a page that changed', async () => {
    const langtang = { entityType: 'trek', entityId: 't1', slug: 'langtang-valley-trek', title: 'Langtang Valley Trek', href: '/treks/langtang-valley-trek', change: 'edited' };
    const entries = [
      { id: 'named', question: 'Is the Langtang Valley Trek hard?', answer: 'It is moderate.', href: null },
      { id: 'linked', question: 'How cold is it?', answer: 'Very cold at night.', href: '/treks/langtang-valley-trek' },
      { id: 'other', question: 'Do you rent sleeping bags?', answer: 'Yes, in Kathmandu.', href: null },
    ];
    const update = vi.fn(async () => ({}));
    const db = { knowledgeEntry: { findMany: vi.fn(async () => entries), update } };
    expect(await flagAnswers([langtang], db)).toBe(2);
    expect(update.mock.calls.map(([a]) => a.where.id)).toEqual(['named', 'linked']);
    expect(update.mock.calls[0][0].data.checkReason).toContain('was changed');
    expect(await flagAnswers([{ ...langtang, change: 'new' }], db)).toBe(0);
  });

  it('records when each kind was read and keeps other features', async () => {
    const db = {
      companySettings: {
        findUnique: vi.fn(async () => ({ features: { chat: true, chatbotSync: { blog: 'old' } } })),
        update: vi.fn(async ({ data }) => data),
      },
    };
    await recordSync(['trek', 'gear'], db, () => new Date('2026-12-22T10:00:00.000Z'));
    expect(db.companySettings.update.mock.calls[0][0].data.features).toEqual({
      chat: true,
      chatbotSync: { blog: 'old', trek: '2026-12-22T10:00:00.000Z', gear: '2026-12-22T10:00:00.000Z' },
    });
  });
});
