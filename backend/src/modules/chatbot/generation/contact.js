import { prisma } from '../../../lib/prisma.js';

const TTL_MS = 5 * 60 * 1000;
let cached = { text: '', details: null, expires: 0 };

function digits(value) {
  return String(value || '').replace(/\D/g, '');
}

async function loadContact() {
  if (Date.now() < cached.expires && cached.details) return cached;
  try {
    const company = await prisma.companySettings.findUnique({ where: { id: 'company' }, select: { branding: true } });
    const b = company?.branding && typeof company.branding === 'object' ? company.branding : {};
    const details = {
      phone: b.contactPhone || '',
      whatsapp: b.whatsapp || '',
      email: b.contactEmail || '',
      address: b.contactAddress || '',
    };
    const lines = [
      details.phone && `Phone: ${details.phone}`,
      details.whatsapp && `WhatsApp: ${details.whatsapp}`,
      details.email && `Email: ${details.email}`,
      details.address && `Office: ${details.address}`,
      'Contact page: /contact',
    ].filter(Boolean);
    cached = {
      details,
      text: `\n\nOUR CONTACT DETAILS (the only correct ones)\n${lines.join('\n')}`,
      expires: Date.now() + TTL_MS,
    };
  } catch {
    return cached;
  }
  return cached;
}

/** Our real contact details, added to every answer's context so the model never has to guess them. */
export async function contactContext() {
  const loaded = await loadContact();
  return loaded.text;
}

function knownPhone(value, details) {
  const n = digits(value);
  if (n.length < 9) return true;
  const allowed = [details.phone, details.whatsapp, '97714021890', '014021890']
    .map(digits)
    .filter(Boolean);
  return allowed.some((item) => n.endsWith(item) || item.endsWith(n) || n.includes(item) || item.includes(n));
}

/** Replace invented phones and emails with the company contact details. */
export async function enforceKnownContacts(answer) {
  const { details } = await loadContact();
  if (!details) return String(answer || '');
  let text = String(answer || '');
  if (details.email) {
    text = text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, (email) =>
      email.toLowerCase() === details.email.toLowerCase() ? email : details.email
    );
  }
  text = text.replace(/(?:\+?\d[\d\s().-]{8,}\d)/g, (phone) => (knownPhone(phone, details) ? phone : details.phone || phone));
  return text;
}
