/**
 * What the website chatbot knows (Admin > Chatbot).
 *
 * Two kinds of knowledge:
 *  - website content, read automatically from treks, regions, blog, ... (see KNOWLEDGE_SOURCES)
 *  - "team answers": questions and answers the admin writes themselves (entityType "custom")
 */

export const KNOWLEDGE_CATEGORIES = [
  'General',
  'Booking & payments',
  'Trek planning',
  'Gear & packing',
  'Safety & health',
  'Visas & permits',
  'Office & contact',
];

export const KNOWLEDGE_LIMITS = {
  question: { min: 5, max: 200 },
  answer: { min: 10, max: 3000 },
  href: { max: 300 },
};

/** Content the assistant reads from the website. `id` is the entityType stored on each indexed chunk. */
export const KNOWLEDGE_SOURCES = [
  { id: 'trek', label: 'Treks', description: 'Overview, day-by-day itinerary and FAQs. Departure dates are always read live', admin: '/admin/treks' },
  { id: 'region', label: 'Regions', description: 'Region guides', admin: '/admin/regions' },
  { id: 'country', label: 'Countries', description: 'Country guides', admin: '/admin/countries' },
  { id: 'tour', label: 'Tours', description: 'Tour programmes and pricing', admin: '/admin/tours' },
  { id: 'blog', label: 'Blog posts', description: 'Published articles and their FAQs', admin: '/admin/blog' },
  { id: 'travelInfo', label: 'Travel info', description: 'Visas, permits, health and practical guides', admin: '/admin/travel-info' },
  { id: 'style', label: 'Travel styles', description: 'Trekking, cultural, family and other styles', admin: '/admin/styles' },
  { id: 'gear', label: 'Rental gear', description: 'Gear you can rent, with daily rates and deposits', admin: '/admin/gear' },
  { id: 'company', label: 'Company details', description: 'Office address, phone, email and opening hours', admin: null },
  { id: 'page', label: 'Company pages', description: 'Our team, safety, booking terms and legal documents', admin: null },
];

export const KNOWLEDGE_SOURCE_IDS = KNOWLEDGE_SOURCES.map((s) => s.id);

/** Questions to try in the "Try it" tab. */
export const SAMPLE_QUESTIONS = [
  'Which trek is best for a first-time trekker?',
  'When is the best time to trek in Nepal?',
  'Where is your office?',
  'Can I rent a sleeping bag?',
  'What permits do I need?',
];

/** Starting points when the team has not written any answers yet. */
export const ANSWER_IDEAS = [
  { question: 'How do I pay for a trek?', category: 'Booking & payments', hint: 'Deposit, accepted methods, when the balance is due.', starter: 'We ask for a 20% deposit to confirm your booking. You can pay by bank transfer or card. The balance is due 30 days before you start.' },
  { question: 'What is your cancellation policy?', category: 'Booking & payments', hint: 'Refund rules and deadlines.', starter: 'You can cancel free of charge up to 45 days before departure. After that, the refund depends on how close the start date is.' },
  { question: 'Do you arrange airport pickup?', category: 'Trek planning', hint: 'What is included and how to arrange it.', starter: 'Yes. A driver meets you at Kathmandu airport with a sign and takes you to your hotel. Send us your flight number a few days before you arrive.' },
  { question: 'Is travel insurance required?', category: 'Safety & health', hint: 'Required cover, for example helicopter evacuation.', starter: 'Yes. Your insurance must cover trekking up to the highest altitude of your route, including helicopter evacuation.' },
];

/** How the assistant knows to flag an answer for the team (kept in sync with the empty-answer text). */
export const UNANSWERED_PREFIX = "I don't have that detail";

export function sourceLabel(id) {
  if (id === 'custom') return 'Team answers';
  return KNOWLEDGE_SOURCES.find((s) => s.id === id)?.label || id;
}

/** Validate and tidy a team answer. Returns { value } or { errors } with plain-English messages. */
export function validateKnowledgeEntry(input = {}, { partial = false } = {}) {
  const errors = {};
  const value = {};
  const L = KNOWLEDGE_LIMITS;

  if (!partial || input.question !== undefined) {
    const q = String(input.question ?? '').trim().replace(/\s+/g, ' ');
    if (q.length < L.question.min) errors.question = 'Write the question a traveller would ask';
    else if (q.length > L.question.max) errors.question = `Keep the question under ${L.question.max} characters`;
    else value.question = q;
  }
  if (!partial || input.answer !== undefined) {
    const a = String(input.answer ?? '').trim();
    if (a.length < L.answer.min) errors.answer = 'Write the answer you would give them';
    else if (a.length > L.answer.max) errors.answer = `Keep the answer under ${L.answer.max} characters`;
    else value.answer = a;
  }
  if (!partial || input.category !== undefined) {
    const c = String(input.category ?? 'General').trim();
    if (!KNOWLEDGE_CATEGORIES.includes(c)) errors.category = 'Choose one of the topics in the list';
    else value.category = c;
  }
  if (!partial || input.href !== undefined) {
    const h = String(input.href ?? '').trim();
    if (!h) value.href = null;
    else if (!/^(\/|https?:\/\/)\S*$/.test(h)) errors.href = 'Use a page on this site such as /nepal/treks, or a full https:// address';
    else if (h.length > L.href.max) errors.href = 'That link is too long';
    else value.href = h;
  }
  if (input.active !== undefined) value.active = input.active === true || input.active === 'true';
  else if (!partial) value.active = true;

  return Object.keys(errors).length ? { errors } : { value };
}
