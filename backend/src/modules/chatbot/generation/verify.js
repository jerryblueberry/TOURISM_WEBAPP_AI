import { dayLine, dayRanges, missingDays } from '../retrieval/liveFacts.js';

/**
 * Checks a finished answer against what the assistant was given. The model writes the sentences; the facts
 * must come from our content.
 */
const isEnglish = (text) => /\b(the|our|we|is|are|you|your|and)\b/i.test(text);

const MONTH = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*';
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function altitudes(text) {
  return [...String(text).matchAll(/(?<![\d,.])(\d{1,2}[,.\s\u00a0\u202f]?\d{3})\s*(?:m|metres?|meters?)\b/gi)].map((m) => m[1].replace(/\D/g, ''));
}

function dates(text) {
  const t = String(text).toLowerCase();
  return [
    ...[...t.matchAll(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ${MONTH}\\b`, 'g'))].map((m) => `${Number(m[1])} ${m[2]}`),
    ...[...t.matchAll(new RegExp(`\\b${MONTH} (\\d{1,2})(?:st|nd|rd|th)?\\b(?!\\d)`, 'g'))].map((m) => `${Number(m[2])} ${m[1]}`),
    ...[...t.matchAll(/\b\d{4}-(\d{2})-(\d{2})\b/g)].map((m) => `${Number(m[2])} ${MONTHS[Number(m[1]) - 1]}`),
  ];
}

function tripLengths(text) {
  return [...String(text).matchAll(/\b(\d{1,2})[\s\u00a0\u202f\u2010\u2011-]days?\b/gi)]
    .filter((m) => Number(m[1]) > 1 && !/\b(remaining|other|extra|last|first|next)\s*$/i.test(text.slice(0, m.index)))
    .map((m) => m[1]);
}

/** Altitudes, dates and trip lengths in the answer that appear nowhere in what it was based on. */
export function unsupportedFacts(answer, basis) {
  const heights = new Set(altitudes(basis));
  const known = new Set(dates(basis));
  const numbers = new Set(String(basis).match(/\d+/g) || []);
  return [
    ...altitudes(answer).filter((h) => !heights.has(h) && !numbers.has(h)),
    ...dates(answer).filter((d) => !known.has(d)),
    ...tripLengths(answer).filter((n) => !numbers.has(n)),
  ];
}

/** Take out the sentences that state something we cannot back up. */
export function dropUnsupported(answer, basis) {
  if (!unsupportedFacts(answer, basis).length) return { answer, dropped: false };
  const kept = answer
    .split('\n')
    .map((line) => {
      const bullet = line.match(/^\s*(?:[-*•]|\d+\.)\s+/)?.[0] || '';
      const rest = line
        .slice(bullet.length)
        .split(/(?<=[.!?])\s+(?=\p{Lu})/u)
        .filter((sentence) => !unsupportedFacts(sentence, basis).length)
        .join(' ');
      return rest ? `${bullet}${rest}` : line.trim() ? null : line;
    })
    .filter((line) => line !== null)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { answer: kept, dropped: true };
}

const namesDay = (text, day) => new RegExp(`(?:^|\\n)\\W*(?:\\p{L}+\\s+)?${day}\\s*[–—:.)-]|\\bday\\s*${day}\\b`, 'iu').test(text);

function itineraryFromPage(f, shown) {
  return [`Here is the day-by-day itinerary of the ${f.title}:`, shown.map((d) => `- **Day ${d.day}** – ${dayLine(d).replace(/^Day \d+: /, '')}`).join('\n')].join('\n\n');
}

/**
 * An itinerary answer must list every day we have, no day we do not have, and say plainly when some are missing.
 * `days` is what was asked for, or null for the whole trip.
 */
export function completeItinerary(answer, facts, days) {
  const f = facts[0];
  if (!f || facts.length > 1) return { answer, complete: true };
  const missing = missingDays(f);
  const wanted = days?.length ? days : null;
  const shown = wanted ? f.days.filter((d) => wanted.includes(d.day)) : f.days;
  const absent = wanted ? missing.filter((d) => wanted.includes(d)) : days ? [] : missing;
  if (!isEnglish(answer) || (days && !wanted)) return { answer, complete: !absent.length };

  if (!shown.length) {
    const which = wanted ? `Day ${dayRanges(wanted)} of the ${f.title} is` : `The day-by-day itinerary of the ${f.title} is`;
    return { answer: `${which} not on our website yet${f.durationDays ? `. The whole trip takes ${f.durationDays} days` : ''}. Our team can share the full schedule with you.`, complete: false };
  }
  const invented = [...answer.matchAll(/\bday\s*(\d{1,2})\b(?!\s*(?:[-–—]|to)\s*\d)/gi)].some((m) => Number(m[1]) > 0 && !f.days.some((d) => d.day === Number(m[1])));
  let text = shown.every((d) => namesDay(answer, d.day)) && !invented ? answer : itineraryFromPage(f, shown);
  text = text.replace(/^(?=\**Day \d+\b)/gm, '- '); // one bullet per day
  if (absent.length) {
    // One clear sentence in place of whatever the model wrote after the last day.
    const lastDay = [...text.matchAll(/^\W*day \d+\b.*$/gim)].pop();
    if (lastDay) text = text.slice(0, lastDay.index + lastDay[0].length);
    text = text.replace(/[^\n.!?]*\b(full schedule|full itinerary|remaining days?|complete (?:schedule|itinerary))\b[^\n.!?]*[.!?]?/gi, '').replace(/\n{3,}/g, '\n\n').trim();
    text += `\n\nDay${absent.length > 1 ? 's' : ''} ${dayRanges(absent)} ${absent.length > 1 ? 'are' : 'is'} not on our website yet. Our team can share the full schedule with you.`;
  }
  return { answer: text, complete: !absent.length };
}
