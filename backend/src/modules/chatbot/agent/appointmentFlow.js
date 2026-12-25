import { env } from '../../../config/env.js';
import {
  formatKtmSlotParts,
  isValidEmail,
  isValidNepalPhone,
  KTM_OFFSET_MIN,
  normalizePhone,
  utcToKtmLabel,
} from '../../appointments/slots.js';
import { runTool } from './tools.js';
import { travelerFollowUps } from '../generation/followUps.js';

const APPT_RE =
  /\b(appoint(ment)?|book\s+(an?\s+)?(office|visit|call|meeting|consult)|schedule\s+(a\s+)?(visit|call|meeting)|office\s+visit|come\s+to\s+(your\s+)?office)\b/i;

const MANAGE_RE =
  /\b(cancel|cancelling|canceled|cancelled|reschedule|re-schedule|change\s+(my\s+)?(appointment|booking|visit|slot|time)|move\s+(my\s+)?(appointment|booking|visit)|update\s+(my\s+)?(appointment|booking))\b/i;

export function looksLikeAppointment(text) {
  return APPT_RE.test(String(text || '')) || looksLikeManageAppointment(text);
}

export function looksLikeManageAppointment(text) {
  return MANAGE_RE.test(String(text || ''));
}

export function extractManageAction(text) {
  const t = String(text || '').toLowerCase();
  const wantsCancel = /\bcancel/.test(t);
  const wantsReschedule = /\b(reschedule|re-schedule|change|move|update)\b/.test(t);
  // Ambiguous opener ("cancel or reschedule") → ask later
  if (wantsCancel && wantsReschedule) return null;
  if (wantsReschedule) return 'reschedule';
  if (wantsCancel) return 'cancel';
  return null;
}

export function extractContact(text, prior = {}) {
  const raw = String(text || '');
  const withoutDates = raw.replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ');
  const emailMatch = raw.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const phoneMatch = withoutDates.match(/(\+?\d[\d\s\-()]{7,}\d)/);
  let name = prior.name || null;
  const nameMatch = raw.match(
    /(?:my name is|i am|i'm|this is)\s+([A-Za-z][A-Za-z\s.'-]{1,60})/i
  );
  if (nameMatch) name = nameMatch[1].replace(/\s+/g, ' ').trim();
  else if (
    !name &&
    raw &&
    !emailMatch &&
    !phoneMatch &&
    !looksLikeAppointment(raw) &&
    !isAffirmative(raw) &&
    !/^(option|slot|#)?\s*\d+$/i.test(raw.trim()) &&
    !/^(cancel|reschedule)\b/i.test(raw.trim()) &&
    /^[A-Za-z][A-Za-z\s.'-]{1,60}$/.test(raw.trim())
  ) {
    name = raw.trim();
  }

  const email = emailMatch ? emailMatch[0] : prior.email || null;
  const phone = phoneMatch ? normalizePhone(phoneMatch[1]) : prior.phone || null;

  return {
    name: name && name.length >= 2 ? name : null,
    email: email && isValidEmail(email) ? email.toLowerCase() : null,
    phone: phone && isValidNepalPhone(phone) ? phone : null,
  };
}

const MONTHS_MAP = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

function ktmDateStrOffset(daysOffset = 0) {
  const shifted = new Date(Date.now() + KTM_OFFSET_MIN * 60 * 1000 + daysOffset * 86400000);
  return shifted.toISOString().slice(0, 10);
}

function parseTypedTime24(text) {
  const t = String(text || '').toLowerCase();
  const m12 = t.match(/\b(\d{1,2})(?::([0-5]\d))?\s*(am|pm)\b/i);
  if (m12) {
    let h = Number(m12[1]);
    const m = Number(m12[2] || 0);
    const ap = m12[3].toLowerCase();
    if (h >= 1 && h <= 12) {
      if (ap === 'pm' && h < 12) h += 12;
      if (ap === 'am' && h === 12) h = 0;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
  }
  const m24 = t.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (m24) {
    return `${String(Number(m24[1])).padStart(2, '0')}:${m24[2]}`;
  }
  return null;
}

function parseTypedDateStr(text, slots = []) {
  const t = String(text || '').toLowerCase();
  const isoDate = t.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (isoDate) return isoDate[1];
  if (/\btoday\b/.test(t)) return ktmDateStrOffset(0);
  if (/\btomorrow\b/.test(t)) return ktmDateStrOffset(1);

  const mDayA = t.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})\b/i
  );
  const mDayB = t.match(
    /\b(\d{1,2})\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i
  );
  const monthToken = mDayA?.[1] || mDayB?.[2];
  const dayNum = Number(mDayA?.[2] || mDayB?.[1] || 0);
  if (monthToken && dayNum >= 1 && dayNum <= 31) {
    const mon = MONTHS_MAP[monthToken.toLowerCase()];
    const suffix = `-${String(mon).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    const found = slots.find((s) => (s.dateStr || String(s.label || '').slice(0, 10)).endsWith(suffix));
    if (found) return found.dateStr || String(found.label).slice(0, 10);
  }
  return null;
}

export function extractSlotIso(text, slots = []) {
  const t = String(text || '').toLowerCase().trim();
  if (!slots.length || !t) return null;

  for (const s of slots) {
    const label = String(s.label || '').toLowerCase();
    const iso = s.startsAt;
    if ((label && t.includes(label)) || (iso && t.includes(String(iso).toLowerCase()))) return iso;
  }

  const numMatch =
    t.match(/^(?:option|slot|#|number)?\s*([1-9]\d*)$/) ||
    t.match(/\b(?:option|slot|#)\s*([1-9]\d*)\b/);
  if (numMatch) {
    const idx = Number(numMatch[1]) - 1;
    if (slots[idx]) return slots[idx].startsAt;
  }

  if (/\b(first|earliest)\b/.test(t) && slots[0]) return slots[0].startsAt;

  const typedTime = parseTypedTime24(t);
  const typedDate = parseTypedDateStr(t, slots);

  if (typedDate && typedTime) {
    const target = `${typedDate} ${typedTime}`;
    const exact = slots.find((s) => String(s.label || '').toLowerCase() === target);
    if (exact) return exact.startsAt;
  }

  if (typedTime && !typedDate) {
    const matches = slots.filter((s) => {
      const hm = s.time24 || String(s.label || '').split(' ')[1];
      return hm === typedTime;
    });
    if (matches.length >= 1) return matches[0].startsAt;
  }

  return null;
}

export function pickCandidateIndex(text, candidates = []) {
  const t = String(text || '').toLowerCase().trim();
  if (!candidates.length) return null;
  const num = t.match(/^(?:option|slot|#|number)?\s*([1-9])\b/) || t.match(/\b(?:option|slot|#)\s*([1-9])\b/);
  if (num) {
    const idx = Number(num[1]) - 1;
    if (candidates[idx]) return idx;
  }
  if (/\b(first|earliest|that one|this one)\b/.test(t)) return 0;
  for (let i = 0; i < candidates.length; i++) {
    const label = String(candidates[i].label || '').toLowerCase();
    if (label && t.includes(label)) return i;
  }
  return null;
}

export function isAffirmative(text) {
  return /^(yes|yep|yeah|confirm|book it|please book|ok|okay|sure|cancel it|please cancel)\b/i.test(
    String(text || '').trim()
  );
}

function datePlus(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function enrichSlots(slots = []) {
  return slots.map((s, i) => {
    const parts = s.time12 && s.dateLabel ? s : formatKtmSlotParts(s.startsAt);
    return {
      ...s,
      index: i + 1,
      dateStr: s.dateStr || parts.dateStr,
      time24: s.time24 || parts.time24,
      time12: s.time12 || parts.time12,
      dateLabel: s.dateLabel || parts.dateLabel,
    };
  });
}

function formatSlots(slots) {
  return enrichSlots(slots)
    .map((s) => `${s.index}. **${s.dateLabel} · ${s.time12}** (${s.time24})`)
    .join('\n');
}

function formatCandidates(candidates) {
  return candidates
    .map((c, i) => {
      const parts = c.time12 && c.dateLabel ? c : formatKtmSlotParts(c.startsAt);
      return `${i + 1}. **${parts.dateLabel} · ${parts.time12}** (${String(c.status || '').toLowerCase()})`;
    })
    .join('\n');
}

function looksLikeTypedSlotAttempt(text) {
  const t = String(text || '').trim();
  if (!t) return false;
  return (
    /^(option|slot|#)?\s*\d+$/i.test(t) ||
    /\b\d{1,2}(?::\d{2})?\s*(am|pm)\b/i.test(t) ||
    /\b([01]?\d|2[0-3]):[0-5]\d\b/.test(t) ||
    /\b\d{4}-\d{2}-\d{2}\b/.test(t)
  );
}

function apptAnswer(answer, agent, followUps = []) {
  return {
    answer,
    sources: [],
    confidence: 'high',
    suggestedFollowUps: travelerFollowUps(followUps),
    agent: { intent: 'appointment', ...agent },
  };
}

/**
 * Guided appointment turn. Returns a full agent-style answer object or null if not handling.
 */
export async function handleAppointmentTurn({ question, history = [], chatSessionId, priorDraft = {} }) {
  if (!env.appointmentsEnabled) {
    return apptAnswer(
      'Appointments are temporarily unavailable online. I can still take your name and email as an inquiry, or you can WhatsApp our Kathmandu office.',
      { disabled: true },
      ['Send an inquiry instead', 'What are your office hours?']
    );
  }

  const wantsBook = APPT_RE.test(String(question || '')) && !looksLikeManageAppointment(question);
  const manage =
    !wantsBook &&
    (looksLikeManageAppointment(question) ||
      priorDraft.mode === 'manage' ||
      Boolean(priorDraft.selectedAppointmentId));

  if (manage) {
    return handleManageTurn({ question, chatSessionId, priorDraft });
  }

  const bookDraft = wantsBook
    ? { ...priorDraft, mode: 'book', action: undefined, selectedAppointmentId: undefined, candidates: undefined }
    : priorDraft;
  return handleBookTurn({ question, chatSessionId, priorDraft: bookDraft });
}

async function handleManageTurn({ question, priorDraft }) {
  const contact = extractContact(question, priorDraft);
  const actionHint = extractManageAction(question) || priorDraft.action || null;

  let email = contact.email || priorDraft.email || null;
  if (!email) {
    const invalidAttempt =
      !looksLikeManageAppointment(question) &&
      (priorDraft.expecting === 'manage_email' || /@/.test(String(question || '')));
    return apptAnswer(
      invalidAttempt
        ? 'That doesn’t look like a valid email address (for example, **name@example.com**). What **email** did you use when booking?'
        : 'I can help cancel or reschedule. What’s the **email** you used when booking?',
      {
        stage: 'manage_collect_email',
        mode: 'manage',
        expecting: 'manage_email',
        action: actionHint,
        draft: { mode: 'manage', action: actionHint, expecting: 'manage_email' },
      }
    );
  }

  email = String(email).trim().toLowerCase();

  const listed = await runTool('listMyAppointments', { email, limit: 5 });
  const candidates =
    priorDraft.candidates?.length && priorDraft.email === email
      ? priorDraft.candidates
      : listed.appointments || [];

  if (!candidates.length) {
    return apptAnswer(
      `I don’t see any upcoming office appointments for **${email}**. Would you like to **book** a new visit?`,
      {
        stage: 'manage_none',
        mode: 'manage',
        draft: { mode: 'manage', email },
      },
      ['Can I book an office visit?', 'Can I try a different email?']
    );
  }

  let selectedId = priorDraft.selectedAppointmentId || null;
  if (!selectedId && candidates.length === 1) {
    selectedId = candidates[0].id;
  }
  if (!selectedId) {
    const idx = pickCandidateIndex(question, candidates);
    if (idx != null) selectedId = candidates[idx].id;
  }

  if (!selectedId) {
    return apptAnswer(
      `Here are your upcoming appointments for **${email}**:\n\n${formatCandidates(candidates)}\n\nReply with **1**, **2**, … to choose one.`,
      {
        stage: 'manage_pick',
        mode: 'manage',
        action: actionHint,
        draft: {
          mode: 'manage',
          email,
          action: actionHint,
          candidates,
        },
      },
      candidates.slice(0, 3).map((c) => c.label)
    );
  }

  const selected = candidates.find((c) => c.id === selectedId) || candidates[0];
  let action = actionHint;
  if (!action) {
    const a = String(question || '').toLowerCase().trim();
    if (a === 'cancel') action = 'cancel';
    if (a === 'reschedule') action = 'reschedule';
  }

  if (!action) {
    return apptAnswer(
      `You selected **${selected.label}**. Would you like to **cancel** it or **reschedule** to a new time?`,
      {
        stage: 'manage_action',
        mode: 'manage',
        draft: {
          mode: 'manage',
          email,
          selectedAppointmentId: selected.id,
          candidates,
          name: selected.name,
          phone: selected.phone,
        },
      },
      ['Cancel', 'Reschedule']
    );
  }

  if (action === 'cancel') {
    if (isAffirmative(question) && priorDraft.action === 'cancel' && priorDraft.selectedAppointmentId === selected.id) {
      const done = await runTool('cancelAppointment', {
        id: selected.id,
        email,
        confirmed: true,
      });
      if (done.cancelled) {
        return apptAnswer(
          `Cancelled — **${selected.label}** (Asia/Kathmandu) is freed. You’re welcome to book again anytime.`,
          {
            stage: 'cancelled',
            mode: 'manage',
            appointmentId: done.appointmentId,
            draft: { email, mode: 'manage' },
          },
          ['Book a new visit', 'Office hours?']
        );
      }
      return apptAnswer(
        `${done.error || 'I couldn’t cancel that appointment.'} Please try again or contact the office.`,
        {
          stage: 'manage_error',
          mode: 'manage',
          draft: { mode: 'manage', email, selectedAppointmentId: selected.id, action: 'cancel', candidates },
        }
      );
    }

    const pending = await runTool('cancelAppointment', {
      id: selected.id,
      email,
      confirmed: false,
    });
    return apptAnswer(pending.prompt, {
      stage: 'confirm_cancel',
      mode: 'manage',
      needsConfirmation: true,
      draft: {
        mode: 'manage',
        email,
        name: selected.name,
        phone: selected.phone,
        selectedAppointmentId: selected.id,
        action: 'cancel',
        candidates,
      },
    }, ['Yes, cancel', 'Reschedule instead']);
  }

  // reschedule
  const listedSlots = await runTool('listAvailableSlots', {
    from: datePlus(0),
    to: datePlus(7),
    limit: 8,
  });
  const slots = enrichSlots(listedSlots.slots || []);
  if (!slots.length) {
    return apptAnswer(
      'I don’t see open slots in the next week to move you to. I can **cancel** this visit instead, or you can try again later.',
      {
        stage: 'manage_no_slots',
        mode: 'manage',
        draft: {
          mode: 'manage',
          email,
          selectedAppointmentId: selected.id,
          action: 'reschedule',
          candidates,
        },
      },
      ['Cancel instead']
    );
  }

  const wantsOtherTimes = /\b(other\s+times?|different\s+time|change\s+time|show\s+slots)\b/i.test(
    String(question || '')
  );
  const picked = wantsOtherTimes
    ? null
    : extractSlotIso(question, slots) ||
      (priorDraft.startsAt && slots.some((s) => s.startsAt === priorDraft.startsAt)
        ? priorDraft.startsAt
        : null);

  if (picked && isAffirmative(question) && priorDraft.action === 'reschedule' && priorDraft.startsAt === picked) {
    const done = await runTool('rescheduleAppointment', {
      id: selected.id,
      email,
      startsAt: picked,
      confirmed: true,
    });
    if (done.rescheduled) {
      return apptAnswer(
        `Rescheduled — you’re now on **${done.label}** (Asia/Kathmandu). We’ll see you then.`,
        {
          stage: 'rescheduled',
          mode: 'manage',
          appointmentId: done.appointmentId,
          draft: { email, mode: 'manage', name: selected.name, phone: selected.phone },
        },
        ['Office address?', 'Cancel this visit']
      );
    }
    return apptAnswer(
      `${done.error || 'I couldn’t move that appointment.'} Here are open times:\n\n${formatSlots(slots)}`,
      {
        stage: 'manage_retry',
        mode: 'manage',
        expecting: 'slot',
        draft: {
          mode: 'manage',
          email,
          selectedAppointmentId: selected.id,
          action: 'reschedule',
          expecting: 'slot',
          candidates,
          name: selected.name,
          phone: selected.phone,
        },
        slots,
      },
      slots.slice(0, 3).map((s) => s.label)
    );
  }

  if (picked && !isAffirmative(question)) {
    const pending = await runTool('rescheduleAppointment', {
      id: selected.id,
      email,
      startsAt: picked,
      confirmed: false,
    });
    return apptAnswer(pending.prompt, {
      stage: 'confirm_reschedule',
      mode: 'manage',
      needsConfirmation: true,
      draft: {
        mode: 'manage',
        email,
        name: selected.name,
        phone: selected.phone,
        selectedAppointmentId: selected.id,
        action: 'reschedule',
        startsAt: picked,
        candidates,
      },
    }, ['Yes, move it', 'Show other times']);
  }

  if (isAffirmative(question) && priorDraft.action === 'reschedule' && priorDraft.startsAt) {
    const done = await runTool('rescheduleAppointment', {
      id: selected.id,
      email,
      startsAt: priorDraft.startsAt,
      confirmed: true,
    });
    if (done.rescheduled) {
      return apptAnswer(
        `Done — moved to **${done.label}** (Asia/Kathmandu).`,
        {
          stage: 'rescheduled',
          mode: 'manage',
          appointmentId: done.appointmentId,
          draft: { email, mode: 'manage' },
        }
      );
    }
  }

  const unmatchedSlotNote =
    !picked && priorDraft.expecting === 'slot' && looksLikeTypedSlotAttempt(question)
      ? `I couldn’t find **${String(question).trim()}** among the open times. Please pick one of the slots below or type its number / time:\n\n`
      : `Moving **${selected.label}**. Here are open office slots (Asia/Kathmandu):\n\n`;

  return apptAnswer(
    `${unmatchedSlotNote}${formatSlots(slots)}\n\nClick a slot below, or type a number (e.g. **1**) or time (e.g. **3:00 PM**).`,
    {
      stage: 'offer_reschedule_slots',
      mode: 'manage',
      expecting: 'slot',
      draft: {
        mode: 'manage',
        email,
        name: selected.name,
        phone: selected.phone,
        selectedAppointmentId: selected.id,
        action: 'reschedule',
        expecting: 'slot',
        candidates,
      },
      slots,
    },
    slots.slice(0, 3).map((s) => s.label)
  );
}

async function handleBookTurn({ question, chatSessionId, priorDraft }) {
  const contact = extractContact(question, priorDraft);
  const missing = [];
  if (!contact.name) missing.push('name');
  if (!contact.email) missing.push('email');
  if (!contact.phone) missing.push('phone');

  if (missing.length) {
    const next = missing[0];
    const q = String(question || '').trim();
    const isOpener = looksLikeAppointment(q);
    let ask;
    if (next === 'name') {
      ask =
        !isOpener && priorDraft.expecting === 'name'
          ? 'Please enter your **full name** (at least 2 letters, without numbers).'
          : 'I’d be glad to book an office visit. May I have your **full name**?';
    } else if (next === 'email') {
      const invalidEmailAttempt =
        !isOpener && (priorDraft.expecting === 'email' || /@/.test(q));
      ask = invalidEmailAttempt
        ? 'That doesn’t look like a valid email address (for example, **name@example.com**). Please enter a valid **email**.'
        : `Thank you${contact.name ? `, ${contact.name}` : ''}. What’s the best **email** for the confirmation?`;
    } else {
      const withoutEmails = q.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, ' ');
      const invalidPhoneAttempt =
        !isOpener && (priorDraft.expecting === 'phone' || /\d{5,}/.test(withoutEmails));
      ask = invalidPhoneAttempt
        ? 'Please enter a valid **Nepali phone number** — a mobile such as **09851134724**, **9851134724**, or **+977 9851134724**, or a landline (e.g. **01-4123456**).'
        : 'Almost there. Please share your **Nepali phone / WhatsApp number** (e.g. **09851134724** or **+977 9851134724**).';
    }
    return apptAnswer(ask, {
      stage: 'collect',
      mode: 'book',
      expecting: next,
      missing,
      draft: { ...contact, mode: 'book', expecting: next },
    });
  }

  const listed = await runTool('listAvailableSlots', {
    from: datePlus(0),
    to: datePlus(7),
    limit: 8,
  });
  const slots = enrichSlots(listed.slots || []);

  if (!slots.length) {
    return apptAnswer(
      'I don’t see open consultation slots in the next week. Would you like me to send a general inquiry to our team instead?',
      { stage: 'no_slots', mode: 'book', draft: { ...contact, mode: 'book' } },
      ['Send an inquiry', 'Try next week']
    );
  }

  const wantsOtherTimes = /\b(other\s+times?|different\s+time|change\s+time|show\s+slots)\b/i.test(
    String(question || '')
  );
  const picked = wantsOtherTimes
    ? null
    : extractSlotIso(question, slots) ||
      (priorDraft.startsAt && slots.some((s) => s.startsAt === priorDraft.startsAt)
        ? priorDraft.startsAt
        : null);

  if (picked && isAffirmative(question) && priorDraft.startsAt === picked) {
    const booked = await runTool('bookAppointment', {
      name: contact.name,
      email: contact.email,
      phone: contact.phone,
      startsAt: picked,
      confirmed: true,
      chatSessionId,
    });
    if (booked.created) {
      const parts = formatKtmSlotParts(booked.startsAt);
      return apptAnswer(
        `You’re booked — thank you, **${contact.name}**.\n\n- **When:** ${parts.dateLabel} · ${parts.time12} (Asia/Kathmandu)\n- **Email:** ${contact.email}\n- **Phone:** ${contact.phone}\n\nOur team in Kathmandu will see this on the appointments board. Feel free to ask anything else about your trek.`,
        { stage: 'booked', mode: 'book', appointmentId: booked.appointmentId },
        ['Office address?', 'Best trek for beginners?', 'Cancel or reschedule']
      );
    }
    return apptAnswer(
      `${booked.error || 'I couldn’t complete that booking.'} Here are open times — pick one to confirm:\n\n${formatSlots(slots)}`,
      { stage: 'retry', mode: 'book', expecting: 'slot', draft: { ...contact, mode: 'book', expecting: 'slot' }, slots },
      slots.slice(0, 3).map((s) => s.label)
    );
  }

  if (picked && !isAffirmative(question)) {
    const pending = await runTool('bookAppointment', {
      name: contact.name,
      email: contact.email,
      phone: contact.phone,
      startsAt: picked,
      confirmed: false,
    });
    return apptAnswer(pending.prompt, {
      stage: 'confirm',
      mode: 'book',
      needsConfirmation: true,
      draft: { ...contact, startsAt: picked, mode: 'book' },
    }, ['Yes, confirm', 'Show other times']);
  }

  if (isAffirmative(question) && priorDraft.startsAt) {
    const booked = await runTool('bookAppointment', {
      name: contact.name,
      email: contact.email,
      phone: contact.phone,
      startsAt: priorDraft.startsAt,
      confirmed: true,
      chatSessionId,
    });
    if (booked.created) {
      const parts = formatKtmSlotParts(booked.startsAt);
      return apptAnswer(
        `Confirmed — **${contact.name}** on **${parts.dateLabel} · ${parts.time12}** (Asia/Kathmandu). We’ve logged it for our Kathmandu team.`,
        { stage: 'booked', mode: 'book', appointmentId: booked.appointmentId },
        ['Office address?', 'Trek recommendations', 'Cancel or reschedule']
      );
    }
  }

  const unmatchedSlotNote =
    !picked && priorDraft.expecting === 'slot' && looksLikeTypedSlotAttempt(question)
      ? `I couldn’t find **${String(question).trim()}** among the open times. Please pick one of the slots below or type its number / time:\n\n`
      : `Thank you, **${contact.name}**. Here are the next open office slots (Asia/Kathmandu):\n\n`;

  return apptAnswer(
    `${unmatchedSlotNote}${formatSlots(slots)}\n\nClick a slot below, or type a number (e.g. **1**) or time (e.g. **3:00 PM**).`,
    {
      stage: 'offer_slots',
      mode: 'book',
      expecting: 'slot',
      draft: { ...contact, mode: 'book', expecting: 'slot' },
      slots,
    },
    slots.slice(0, 3).map((s) => s.label)
  );
}

export function mergeDraftFromHistory(history = []) {
  let draft = {};
  for (const msg of history) {
    if (msg.role === 'assistant' && msg.meta?.agent) {
      const agent = msg.meta.agent;
      if (agent.draft) draft = { ...draft, ...agent.draft };
      if (agent.mode) draft.mode = agent.mode;
      if (agent.stage) draft.stage = agent.stage;
      if (agent.action) draft.action = agent.action;
      if (agent.expecting) draft.expecting = agent.expecting;
      else if (['confirm', 'confirm_cancel', 'confirm_reschedule', 'booked', 'cancelled', 'rescheduled'].includes(agent.stage)) {
        delete draft.expecting;
      }
    }
    if (msg.role === 'user') {
      draft = { ...draft, ...extractContact(msg.content, draft) };
      const action = extractManageAction(msg.content);
      if (action) {
        draft.mode = 'manage';
        draft.action = action;
      }
    }
  }
  return draft;
}
