import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../lib/errors.js';
import { isSeoTaskId } from '@tourism/shared';

/**
 * Ticks on the manual SEO tasks (Admin > SEO checklist), stored as
 * `features.seoChecklist = { [taskId]: ISO date }`. Only known task ids are accepted and the rest of
 * `features` is left untouched.
 */
export function parseSeoTaskInput(body = {}) {
  const id = String(body.id ?? '');
  if (!isSeoTaskId(id)) throw new AppError('Unknown checklist item', 400, { fields: { id: 'Unknown checklist item' } });
  return { id, done: body.done === true };
}

export async function saveSeoTask(body, db = prisma, now = () => new Date()) {
  const { id, done } = parseSeoTaskInput(body);
  const existing = await db.companySettings.findUnique({ where: { id: 'company' } });
  if (!existing) throw new AppError('Company settings not found', 404);
  const features = existing.features && typeof existing.features === 'object' && !Array.isArray(existing.features) ? { ...existing.features } : {};
  const checklist = features.seoChecklist && typeof features.seoChecklist === 'object' ? { ...features.seoChecklist } : {};
  if (done) checklist[id] = now().toISOString();
  else delete checklist[id];
  features.seoChecklist = checklist;
  const company = await db.companySettings.update({ where: { id: 'company' }, data: { features } });
  return { company, seoChecklist: checklist };
}
