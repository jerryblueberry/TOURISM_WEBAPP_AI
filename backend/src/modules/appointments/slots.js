/** Nepal has no DST — fixed UTC+5:45 */
export const KTM_OFFSET_MIN = 5 * 60 + 45;
export const DEFAULT_TZ = 'Asia/Kathmandu';

export function parseHm(hm) {
  const m = String(hm || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) throw new Error(`Invalid time: ${hm}`);
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) throw new Error(`Invalid time: ${hm}`);
  return { h, m: min };
}

/** Wall-clock date+time in Asia/Kathmandu → UTC Date */
export function ktmWallToUtc(dateStr, h, m) {
  const [y, mo, d] = String(dateStr)
    .split('-')
    .map((x) => Number(x));
  const asIfUtc = Date.UTC(y, mo - 1, d, h, m, 0, 0);
  return new Date(asIfUtc - KTM_OFFSET_MIN * 60 * 1000);
}

export function utcToKtmLabel(date) {
  const shifted = new Date(date.getTime() + KTM_OFFSET_MIN * 60 * 1000);
  const y = shifted.getUTCFullYear();
  const mo = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  return `${y}-${mo}-${d} ${hh}:${mm}`;
}

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Format UTC Date (or ISO string) into structured Asia/Kathmandu display metadata */
export function formatKtmSlotParts(startsAt) {
  const date = startsAt instanceof Date ? startsAt : new Date(startsAt);
  const shifted = new Date(date.getTime() + KTM_OFFSET_MIN * 60 * 1000);
  const y = shifted.getUTCFullYear();
  const mo = shifted.getUTCMonth();
  const d = shifted.getUTCDate();
  const hh = shifted.getUTCHours();
  const mm = shifted.getUTCMinutes();
  const dateStr = `${y}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const time24 = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const period = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 || 12;
  const time12 = `${h12}:${String(mm).padStart(2, '0')} ${period}`;
  const weekday = WEEKDAYS_SHORT[shifted.getUTCDay()];
  const monthName = MONTHS_SHORT[mo];
  return {
    label: `${dateStr} ${time24}`,
    dateStr,
    time24,
    time12,
    dateLabel: `${weekday}, ${monthName} ${d}`,
  };
}

/** JS weekday: 0=Sun … 6=Sat for a YYYY-MM-DD calendar day in KTM */
export function weekdayForDateStr(dateStr) {
  const [y, mo, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, mo - 1, d, 12, 0, 0)).getUTCDay();
}

/**
 * @param {string} dateStr YYYY-MM-DD (Kathmandu calendar day)
 * @param {Array<{weekday:number,startTime:string,endTime:string,slotMinutes:number,capacity:number,active?:boolean}>} rules
 * @param {Set<string>} takenStartIsos ISO strings of occupied starts (capacity 1 for now via set)
 */
export function buildSlotsForDay(dateStr, rules, takenStartIsos = new Set()) {
  const weekday = weekdayForDay(dateStr);
  const active = (rules || []).filter((r) => r.active !== false && r.weekday === weekday);
  const out = [];

  for (const rule of active) {
    const start = parseHm(rule.startTime);
    const end = parseHm(rule.endTime);
    const step = Number(rule.slotMinutes) || 30;
    let mins = start.h * 60 + start.m;
    const endMins = end.h * 60 + end.m;

    while (mins + step <= endMins) {
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      const startsAt = ktmWallToUtc(dateStr, h, m);
      const endsAt = new Date(startsAt.getTime() + step * 60 * 1000);
      const iso = startsAt.toISOString();
      if (!takenStartIsos.has(iso)) {
        out.push({
          startsAt,
          endsAt,
          label: utcToKtmLabel(startsAt),
          capacity: rule.capacity ?? 1,
          ruleId: rule.id || null,
        });
      }
      mins += step;
    }
  }

  out.sort((a, b) => a.startsAt - b.startsAt);
  return out;
}

function weekdayForDay(dateStr) {
  return weekdayForDateStr(dateStr);
}

export function isValidEmail(email) {
  const trimmed = String(email || '').trim();
  if (!trimmed || trimmed.length > 254 || trimmed.includes('..')) return false;
  return /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)*\.[A-Za-z]{2,}$/.test(trimmed);
}

/** Public company mobile, used in examples instead of a personal number. */
export const COMPANY_MOBILE = '9851134724';
export const COMPANY_MOBILE_LOCAL = `0${COMPANY_MOBILE}`;

export function normalizePhone(phone) {
  let cleaned = String(phone || '').replace(/[^\d+]/g, '');
  if (cleaned.startsWith('00977')) cleaned = `+977${cleaned.slice(5)}`;
  else if (/^977(?:9[6-8]\d{8}|[1-9]\d{7})$/.test(cleaned)) cleaned = `+${cleaned}`;
  // Nepali mobiles are often typed with the local trunk prefix: 098XXXXXXXX.
  if (/^09[6-8]\d{8}$/.test(cleaned)) cleaned = cleaned.slice(1);
  if (/^\+97709[6-8]\d{8}$/.test(cleaned)) cleaned = `+977${cleaned.slice(5)}`;
  return cleaned;
}

/**
 * Nepali phone validation:
 * - Mobile: 10 digits starting with 98, 97, or 96 (optional +977 / 977 / 00977 / leading 0)
 * - Landline: 0[1-9] + 7 digits (e.g. 01-4123456) or +977[1-9] + 7 digits
 */
export function isValidNepalPhone(phone) {
  const n = normalizePhone(phone);
  return (
    /^(?:\+977)?9[6-8]\d{8}$/.test(n) ||
    /^(?:\+977[1-9]\d{7}|0[1-9]\d{7})$/.test(n)
  );
}

export function isValidPhone(phone) {
  return isValidNepalPhone(phone);
}

export function eachDateStr(fromStr, toStr) {
  const out = [];
  let cur = fromStr;
  while (cur <= toStr) {
    out.push(cur);
    const [y, m, d] = cur.split('-').map(Number);
    const next = new Date(Date.UTC(y, m - 1, d + 1));
    cur = next.toISOString().slice(0, 10);
  }
  return out;
}
