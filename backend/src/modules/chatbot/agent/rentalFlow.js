import { env } from '../../../config/env.js';
import { isValidEmail } from '../../appointments/slots.js';
import { isLoosePhone } from '../../rentals/availability.js';
import { runTool } from './tools.js';
import { travelerFollowUps } from '../generation/followUps.js';

const RENTAL_RE =
  /\b(rent(al|ing)?|gear\s+rental|hire\s+(gear|equipment)|sleeping\s+bag|down\s+jacket|trekking\s+poles?|crampons?|duffel)\b/i;

const DATE_RE = /\b(20\d{2}-\d{2}-\d{2})\b/g;

const PLAIN_NAME = /^(?!(?:yes|no|ok|okay|sure|change|show|continue|cancel|rent)\b)\p{L}[\p{L}\s.'’-]{1,60}$/iu;

/** Dates a few weeks ahead, so the example is never in the past. */
function exampleDates() {
  const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
  return `${day(21)} ${day(31)}`;
}

export function looksLikeRental(text) {
  return RENTAL_RE.test(String(text || ''));
}

export function extractRentalContact(text, prior = {}) {
  const emailMatch = String(text || '').match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const phoneMatch = String(text || '').replace(DATE_RE, ' ').match(/(\+?\d[\d\s\-()]{7,}\d)/);
  let name = prior.name || null;
  const nameMatch = String(text || '').match(
    /(?:my name is|i am|i'm|this is)\s+([A-Za-z][A-Za-z\s.'-]{1,60})/i
  );
  if (nameMatch) name = nameMatch[1].replace(/\s+/g, ' ').trim();
  // Asked for a name, people simply type it.
  else if (prior.stage === 'name' && !name && PLAIN_NAME.test(String(text || '').trim())) name = String(text).replace(/\s+/g, ' ').trim();

  const email = emailMatch ? emailMatch[0].toLowerCase() : prior.email || null;
  const phone = phoneMatch ? phoneMatch[1].replace(/\s+/g, '') : prior.phone || null;
  return {
    name: name && name.length >= 2 ? name : prior.name || null,
    email: email && isValidEmail(email) ? email : prior.email || null,
    phone: phone && isLoosePhone(phone) ? phone : prior.phone || null,
  };
}

export function extractDates(text, prior = {}) {
  const found = String(text || '').match(DATE_RE) || [];
  return {
    pickupDate: found[0] || prior.pickupDate || null,
    returnDate: found[1] || prior.returnDate || null,
  };
}

export function mergeRentalDraftFromHistory(history = []) {
  let draft = {};
  for (const msg of history) {
    if (msg.role === 'assistant' && msg.meta?.agent?.intent === 'rental') {
      if (msg.meta.agent.draft) draft = { ...draft, ...msg.meta.agent.draft };
      // HITL confirm checks priorDraft.stage; stage lives on agent, not always inside draft
      if (msg.meta.agent.stage) draft.stage = msg.meta.agent.stage;
    }
    if (msg.role === 'user') {
      draft = { ...draft, ...extractRentalContact(msg.content, draft), ...extractDates(msg.content, draft) };
    }
  }
  return draft;
}

function isAffirmative(text) {
  return /^(yes|yep|yeah|confirm|ok|okay|sure|please)\b/i.test(String(text || '').trim());
}

function formatCatalog(items) {
  return items
    .slice(0, 12)
    .map(
      (g, i) =>
        `${i + 1}. **${g.title}**` +
        (env.showPublicPrices ? ` — ${g.currency} ${g.dailyRate}/day` : '') +
        (g.sizes?.length ? ` · sizes ${g.sizes.join(', ')}` : '')
    )
    .join('\n');
}

function pickItems(text, catalog, priorItems = []) {
  const t = String(text || '').toLowerCase();
  const picked = [...priorItems];
  const nums = [...t.replace(DATE_RE, ' ').matchAll(/\b([1-9]|1[0-2])\b/g)].map((m) => Number(m[1]));
  for (const n of nums) {
    const g = catalog[n - 1];
    if (g && !picked.some((p) => p.slug === g.slug)) picked.push({ slug: g.slug, gearId: g.id, qty: 1, title: g.title });
  }
  for (const g of catalog) {
    if (t.includes(g.title.toLowerCase()) || t.includes(g.slug.replace(/-/g, ' '))) {
      if (!picked.some((p) => p.slug === g.slug)) {
        picked.push({ slug: g.slug, gearId: g.id, qty: 1, title: g.title });
      }
    }
  }
  return picked;
}

function answer(text, agent, followUps = []) {
  return {
    answer: text,
    sources: [],
    confidence: 'high',
    suggestedFollowUps: travelerFollowUps(followUps),
    agent: { intent: 'rental', ...agent },
  };
}

export async function handleRentalTurn({ question, history = [], chatSessionId, priorDraft = {} }) {
  if (!env.rentalsEnabled) {
    return answer(
      'Gear rental is paused online right now. I can still take an inquiry, or you can WhatsApp our Kathmandu office.',
      { disabled: true },
      ['Send an inquiry', 'Where is your office?']
    );
  }

  const listed = await runTool('listGear', {});
  const catalog = listed.items || [];
  if (!catalog.length) {
    return answer(
      'Our rental catalog is being updated. Please check back shortly or visit the office in Kathmandu.',
      { stage: 'empty' }
    );
  }

  const lastAssistant = [...history].reverse().find((m) => m.role === 'assistant');
  const lastStage = lastAssistant?.meta?.agent?.stage || priorDraft.stage || null;

  const draft = {
    ...priorDraft,
    ...extractRentalContact(question, priorDraft),
    ...extractDates(question, priorDraft),
  };
  if (/\bchange items\b/i.test(question)) {
    draft.items = [];
  } else {
    draft.items = pickItems(question, catalog, priorDraft.items || []);
  }
  if (lastStage) draft.stage = lastStage;

  const browseOnly =
    /\b(what|which|list|catalog|available|price|cost|how much)\b/i.test(question) &&
    !/\b(rent|hire|book|need|want)\b/i.test(question) &&
    !draft.items.length;

  if (browseOnly || (!draft.items.length && !priorDraft.stage)) {
    return answer(
      `We rent trek gear from our Kathmandu office (pay on pickup).\n\n${formatCatalog(catalog)}\n\nTell me the **item numbers** (or names), plus pickup and return dates as **YYYY-MM-DD**.`,
      { stage: 'catalog', draft: { ...draft, items: draft.items, catalogShown: true, stage: 'catalog' } },
      ['I need a sleeping bag', 'Rent poles and a down jacket']
    );
  }

  if (!draft.items.length) {
    return answer(
      `Which items would you like? Reply with numbers:\n\n${formatCatalog(catalog)}`,
      { stage: 'pick_items', draft },
      catalog.slice(0, 3).map((g) => `Rent ${g.title}`)
    );
  }

  if (!draft.pickupDate || !draft.returnDate) {
    return answer(
      `Great — ${draft.items.map((i) => i.title || i.slug).join(', ')}.\n\nPlease share **pickup** and **return** dates as YYYY-MM-DD (e.g. ${exampleDates()}).`,
      { stage: 'dates', draft },
      [exampleDates()]
    );
  }

  const check = await runTool('checkRentalAvailability', {
    pickupDate: draft.pickupDate,
    returnDate: draft.returnDate,
    items: draft.items.map((i) => ({ gearId: i.gearId, slug: i.slug, qty: i.qty || 1, size: i.size })),
  });
  if (!check.ok) {
    return answer(
      `${check.error || 'Some items are not free for those dates.'} Try other dates or fewer items.\n\n${formatCatalog(catalog)}`,
      { stage: 'unavailable', draft },
      ['Change dates', 'Show catalog']
    );
  }

  if (!draft.name) {
    return answer('Almost there. May I have your **full name** for the rental request?', {
      stage: 'name',
      draft,
    });
  }
  if (!draft.email) {
    return answer(`Thank you, ${draft.name}. What’s the best **email**?`, { stage: 'email', draft });
  }
  if (!draft.phone) {
    return answer('Please share your **phone / WhatsApp** (with country code if possible).', {
      stage: 'phone',
      draft,
    });
  }

  if (isAffirmative(question) && (priorDraft.stage === 'confirm' || lastStage === 'confirm')) {
    const done = await runTool('requestRental', {
      name: draft.name,
      email: draft.email,
      phone: draft.phone,
      pickupDate: draft.pickupDate,
      returnDate: draft.returnDate,
      items: draft.items.map((i) => ({ gearId: i.gearId, slug: i.slug, qty: i.qty || 1, size: i.size })),
      confirmed: true,
      chatSessionId,
    });
    if (done.created) {
      return answer(
        `Request received — thank you, **${draft.name}**.\n\n- **When:** ${draft.pickupDate} → ${draft.returnDate} (${done.days} day${done.days === 1 ? '' : 's'})${env.showPublicPrices ? `\n- **Estimate:** ${done.currency} ${done.estimatedTotal}` : ''}\n- Pay and collect at our Kathmandu office.\n\nWe’ll confirm stock and the total by email.`,
        { stage: 'requested', rentalId: done.rentalId },
        ['Where is your office?', 'Best trek for beginners?']
      );
    }
    return answer(`${done.error || 'I couldn’t send that request.'} Please try again or use the gear page.`, {
      stage: 'error',
      draft,
    });
  }

  const pending = await runTool('requestRental', {
    name: draft.name,
    email: draft.email,
    phone: draft.phone,
    pickupDate: draft.pickupDate,
    returnDate: draft.returnDate,
    items: draft.items.map((i) => ({ gearId: i.gearId, slug: i.slug, qty: i.qty || 1, size: i.size })),
    confirmed: false,
  });
  return answer(
    env.showPublicPrices
      ? `${pending.prompt}\n\nEstimated total: **USD ${check.estimatedTotal}** for ${check.days} day(s).`
      : `${pending.prompt}\n\nWe’ll send you the total when we confirm.`,
    { stage: 'confirm', needsConfirmation: true, draft: { ...draft, stage: 'confirm' } },
    ['Yes, send the request', 'Change items']
  );
}
