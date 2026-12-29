import { prisma } from '../../../lib/prisma.js';
import { AppError } from '../../../lib/errors.js';
import { validateKnowledgeEntry } from '@tourism/shared';
import { syncTeamAnswer, removeTeamAnswer } from '../ingest/pipeline.js';

/**
 * Team answers: questions and answers written in Admin > Chatbot. Saving makes the answer searchable
 * straight away (only that one entry is re-indexed), so there is no "rebuild" step for the admin.
 * `index` is injectable for tests.
 */
const defaultIndex = { sync: syncTeamAnswer, remove: removeTeamAnswer };

function fail(errors) {
  throw new AppError('Please fix the highlighted fields', 400, { fields: errors });
}

export async function listEntries(db = prisma) {
  return db.knowledgeEntry.findMany({ orderBy: [{ updatedAt: 'desc' }] });
}

export async function createEntry(body, { db = prisma, index = defaultIndex } = {}) {
  const { value, errors } = validateKnowledgeEntry(body);
  if (errors) fail(errors);
  const dupe = await db.knowledgeEntry.findFirst({ where: { question: { equals: value.question, mode: 'insensitive' } } });
  if (dupe) fail({ question: 'You already have an answer for this question. Edit that one instead.' });
  const entry = await db.knowledgeEntry.create({ data: value });
  await index.sync(entry);
  return entry;
}

export async function updateEntry(id, body, { db = prisma, index = defaultIndex } = {}) {
  const existing = await db.knowledgeEntry.findUnique({ where: { id } });
  if (!existing) throw new AppError('Answer not found', 404);
  const { value, errors } = validateKnowledgeEntry(body, { partial: true });
  if (errors) fail(errors);
  if (value.question && value.question.toLowerCase() !== existing.question.toLowerCase()) {
    const dupe = await db.knowledgeEntry.findFirst({ where: { question: { equals: value.question, mode: 'insensitive' }, NOT: { id } } });
    if (dupe) fail({ question: 'You already have an answer for this question. Edit that one instead.' });
  }
  // Editing the text counts as having checked it. Switching it on or off does not.
  const edited = value.question !== undefined || value.answer !== undefined;
  const entry = await db.knowledgeEntry.update({ where: { id }, data: { ...value, ...(edited || body.checked === true ? { checkReason: null } : {}) } });
  await index.sync(entry);
  return entry;
}

export async function deleteEntry(id, { db = prisma, index = defaultIndex } = {}) {
  const existing = await db.knowledgeEntry.findUnique({ where: { id } });
  if (!existing) throw new AppError('Answer not found', 404);
  await db.knowledgeEntry.delete({ where: { id } });
  await index.remove(id);
}
