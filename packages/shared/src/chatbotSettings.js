/**
 * What the team tells the chatbot directly (Admin > Chatbot > Contact & notes):
 *  - contact: the details it gives travellers when they ask how to reach us
 *  - notes:   facts and guidance it keeps in mind for every answer
 * Stored in `CompanySettings.features.chatbot`.
 */

/** Our real details. The website uses them too, and the chatbot gives them until the team saves its own. */
export const DEFAULT_CONTACT = {
  phone: '+977 9851134724',
  whatsapp: '+977 9851087925',
  officePhone: '+977-1-4021890',
  email: 'yatrahimalaya2008@gmail.com',
  address: 'Tarkeshwar-11 (Ananda Tole), Kathmandu, Nepal',
  hours: '',
};

export const CONTACT_FIELDS = [
  { id: 'phone', label: 'Phone', type: 'tel', max: 40, placeholder: '+977 98…' },
  { id: 'whatsapp', label: 'WhatsApp', type: 'tel', max: 40, placeholder: '+977 98…' },
  { id: 'officePhone', label: 'Office phone', type: 'tel', max: 40, placeholder: '+977-1-…' },
  { id: 'email', label: 'Email', type: 'email', max: 120, placeholder: 'you@example.com' },
  { id: 'address', label: 'Office address', type: 'text', max: 200, placeholder: 'Street, city, country' },
  { id: 'hours', label: 'Opening hours', type: 'text', max: 120, placeholder: 'e.g. Sunday to Friday, 10 AM to 5 PM' },
];

export const CHATBOT_NOTES_MAX = 2000;

const clean = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();

/** Returns { value: { contact, notes } } or { errors } with plain-English messages. */
export function validateChatbotSettings(input = {}) {
  const errors = {};
  const contact = {};
  const given = input.contact && typeof input.contact === 'object' ? input.contact : {};

  for (const field of CONTACT_FIELDS) {
    const v = clean(given[field.id]);
    if (v.length > field.max) errors[field.id] = `Keep this under ${field.max} characters`;
    else if (v && field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) errors[field.id] = 'Enter a full email address';
    else if (v && field.type === 'tel' && (!/^\+?[\d\s().-]+$/.test(v) || v.replace(/\D/g, '').length < 7)) errors[field.id] = 'Enter a full phone number, with the country code';
    contact[field.id] = v;
  }
  if (!errors.phone && !errors.whatsapp && !errors.email && !contact.phone && !contact.whatsapp && !contact.email) {
    errors.phone = 'Give at least a phone, WhatsApp or email, so travellers can reach you';
  }

  const notes = String(input.notes ?? '').replace(/\r\n/g, '\n').trim();
  if (notes.length > CHATBOT_NOTES_MAX) errors.notes = `Keep the notes under ${CHATBOT_NOTES_MAX} characters`;

  return Object.keys(errors).length ? { errors } : { value: { contact, notes } };
}
