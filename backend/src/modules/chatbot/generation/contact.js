import { prisma } from '../../../lib/prisma.js';

const TTL_MS = 5 * 60 * 1000;
let cached = { text: '', expires: 0 };

/** Our real contact details, added to every answer's context so the model never has to guess them. */
export async function contactContext() {
  if (Date.now() < cached.expires) return cached.text;
  try {
    const company = await prisma.companySettings.findUnique({ where: { id: 'company' }, select: { branding: true } });
    const b = company?.branding && typeof company.branding === 'object' ? company.branding : {};
    const lines = [
      b.contactPhone && `Phone: ${b.contactPhone}`,
      b.whatsapp && `WhatsApp: ${b.whatsapp}`,
      b.contactEmail && `Email: ${b.contactEmail}`,
      b.contactAddress && `Office: ${b.contactAddress}`,
      'Contact page: /contact',
    ].filter(Boolean);
    cached = { text: `\n\nOUR CONTACT DETAILS (the only correct ones)\n${lines.join('\n')}`, expires: Date.now() + TTL_MS };
  } catch {
    return cached.text;
  }
  return cached.text;
}
