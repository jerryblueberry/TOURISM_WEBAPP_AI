import { CONTACT_FIELDS, DEFAULT_CONTACT, validateChatbotSettings } from '@tourism/shared';
import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../lib/errors.js';

/**
 * Contact details and notes the team manages in Admin > Chatbot > Contact & notes.
 * Contact order: what the team saved there, then older company settings, then the details on our website.
 */
const TTL_MS = 5 * 60 * 1000;
let cached = null;

const plain = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

export function resolveSettings(company) {
  const saved = plain(plain(company?.features).chatbot);
  const b = plain(company?.branding);
  const older = {
    phone: b.contactPhone,
    whatsapp: b.whatsapp,
    email: b.contactEmail,
    address: b.contactAddress,
    hours: b.officeHours,
  };
  const contact = {};
  for (const { id } of CONTACT_FIELDS) {
    // A field the team saved as empty stays empty: they chose not to give it out.
    contact[id] = saved.contact && id in saved.contact ? String(saved.contact[id] || '') : older[id] || DEFAULT_CONTACT[id];
  }
  return { contact, notes: typeof saved.notes === 'string' ? saved.notes : '' };
}

export async function getChatbotSettings({ db = prisma, fresh = false } = {}) {
  if (!fresh && cached && Date.now() < cached.expires) return cached.value;
  try {
    const company = await db.companySettings.findUnique({ where: { id: 'company' }, select: { branding: true, features: true } });
    cached = { value: resolveSettings(company), expires: Date.now() + TTL_MS };
    return cached.value;
  } catch {
    // The database is unreachable: our website details are still right.
    return cached?.value || resolveSettings(null);
  }
}

export async function saveChatbotSettings(body, db = prisma) {
  const { value, errors } = validateChatbotSettings(body);
  if (errors) throw new AppError('Please fix the highlighted fields', 400, { fields: errors });
  const existing = await db.companySettings.findUnique({ where: { id: 'company' } });
  if (!existing) throw new AppError('Company settings not found', 404);
  await db.companySettings.update({ where: { id: 'company' }, data: { features: { ...plain(existing.features), chatbot: value } } });
  cached = null;
  return value;
}
