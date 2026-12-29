import { getChatbotSettings } from '../settings.js';

/** Questions about where we are or how to reach us ("Where does the trek start?" is not one). */
export const CONTACT_INTENT =
  /\b(offices?|headquarters|hq|address|contact|telephone|phone(?! (?:signal|network|coverage|reception|charg))|e-?mail|whats ?app|(?:call|visit|reach|meet) you|where (?:are|is) (?:you|your|yatra)|you (?:based|located)|your location|yatra himalaya (?:based|located))\b/i;

const LABELS = [
  ['phone', 'Phone'],
  ['whatsapp', 'WhatsApp'],
  ['officePhone', 'Office phone'],
  ['email', 'Email'],
  ['address', 'Office'],
  ['hours', 'Opening hours'],
];

export function contactLines(contact, ids = LABELS.map(([id]) => id)) {
  return LABELS.filter(([id]) => ids.includes(id) && contact[id]).map(([id, label]) => `- **${label}**: ${contact[id]}`);
}

/** Our real contact details, added to every answer's context so the model never has to guess them. */
export async function contactContext() {
  const { contact } = await getChatbotSettings();
  const lines = LABELS.filter(([id]) => contact[id]).map(([id, label]) => `${label}: ${contact[id]}`);
  return `\n\nOUR CONTACT DETAILS (the only correct ones)\n${lines.join('\n')}`;
}

/** Said when nothing we know covers the question. Starts with UNANSWERED_PREFIX, so it reaches "To review". */
export async function emptyAnswer() {
  const { contact } = await getChatbotSettings();
  return [
    "I don't have that detail in my notes just yet, but our team in Kathmandu will be happy to help:",
    contactLines(contact, ['phone', 'whatsapp', 'email']).join('\n'),
  ].join('\n\n');
}

/** Said when the AI service is down or too busy, so a traveller can still reach a person. */
export async function busyAnswer() {
  const { contact } = await getChatbotSettings();
  return [
    "Sorry, I can't answer right now. Please try again in a minute, or reach our team directly:",
    contactLines(contact, ['phone', 'whatsapp', 'email']).join('\n'),
  ].join('\n\n');
}

// Models often write numbers with non-breaking hyphens and spaces.
const PHONE = /\+?\d[\d \t().\-\u00a0\u2010\u2011\u202f]{7,}\d/g;
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

const digits = (value) => String(value || '').replace(/\D/g, '');

/** Tells a phone number from dates, altitudes and price ranges, which must stay as written. */
function looksLikePhone(value) {
  const n = digits(value);
  if (n.length < 9 || /\b\d{4}-\d{2}-\d{2}\b/.test(value)) return false;
  return value.trim().startsWith('+') || /^(0|977|9[678]\d{8}$)/.test(n);
}

/**
 * Replace invented phones and emails with the company's. Numbers and addresses that appear in what the
 * assistant read (`context`), such as an embassy phone in a visa guide, are left alone.
 */
export async function enforceKnownContacts(answer, context = '') {
  const { contact } = await getChatbotSettings();
  const source = String(context || '');
  const emails = new Set([contact.email, ...(source.match(EMAIL) || [])].filter(Boolean).map((e) => e.toLowerCase()));
  const phones = [contact.phone, contact.whatsapp, contact.officePhone, ...(source.match(PHONE) || []).filter(looksLikePhone)]
    .map(digits)
    .filter((n) => n.length >= 7);

  let text = String(answer || '');
  if (contact.email) text = text.replace(EMAIL, (email) => (emails.has(email.toLowerCase()) ? email : contact.email));
  const ourPhone = contact.phone || contact.whatsapp || contact.officePhone;
  if (ourPhone) {
    text = text.replace(PHONE, (phone) => {
      if (!looksLikePhone(phone)) return phone;
      const n = digits(phone);
      return phones.some((known) => n.endsWith(known) || known.endsWith(n)) ? phone : ourPhone;
    });
  }
  return text;
}
