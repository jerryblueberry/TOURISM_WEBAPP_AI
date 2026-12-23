/**
 * Seed random demo appointments across the next 2 weeks (open office days).
 * Idempotent for demo rows: deletes prior appointments with notes starting with [demo].
 *
 *   node scripts/seed-appointment-demo.js
 *   node scripts/seed-appointment-demo.js --count=18
 */
import { PrismaClient } from '@prisma/client';
import { ktmWallToUtc, weekdayForDateStr, utcToKtmLabel } from '../src/modules/appointments/slots.js';

const prisma = new PrismaClient();
const DEMO_TAG = '[demo]';

const NAMES = [
  'Ava Chen',
  'Marcus Weber',
  'Priya Sharma',
  'Tomás Álvarez',
  'Emily Brooks',
  'Kenji Sato',
  'Sofia Rossi',
  'Liam O’Connor',
  'Nadia Hassan',
  'Oliver Wright',
  'Ananya Gurung',
  'Jonas Berg',
  'Claire Dubois',
  'Diego Morales',
  'Hannah Kim',
  'Ravi Thapa',
];

const NOTES = [
  'Wants Annapurna Base Camp consult',
  'First-time trekker — fitness questions',
  'Comparing Everest Classic vs Gokyo',
  'Group of 4 — private departure interest',
  'Visa timing + permit questions',
  'Gear checklist walkthrough',
  'Short visit while in Thamel',
  'French-speaking preferred if possible',
];

const STATUSES = ['REQUESTED', 'CONFIRMED', 'REQUESTED', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'];
const SOURCES = ['CHAT', 'CHAT', 'ADMIN', 'WEB_FORM'];

function parseCount() {
  const arg = process.argv.find((a) => a.startsWith('--count='));
  const n = arg ? Number(arg.split('=')[1]) : 16;
  return Math.min(40, Math.max(6, Number.isFinite(n) ? n : 16));
}

function rand(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function ktmTodayStr() {
  const shifted = new Date(Date.now() + (5 * 60 + 45) * 60 * 1000);
  return shifted.toISOString().slice(0, 10);
}

function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + days));
  return next.toISOString().slice(0, 10);
}

/** Open days in next 14 calendar days (skip Saturday = 6) */
function openDaysNextTwoWeeks() {
  const start = ktmTodayStr();
  const days = [];
  for (let i = 1; i <= 14; i += 1) {
    const ds = addDays(start, i);
    if (weekdayForDateStr(ds) !== 6) days.push(ds);
  }
  return days;
}

/** Half-hour slots 10:00–16:30 */
function randomSlotHm() {
  const hour = randInt(10, 16);
  const minute = Math.random() < 0.5 ? 0 : 30;
  if (hour === 16 && minute === 30) return { h: 16, m: 0 };
  return { h: hour, m: minute };
}

function slugEmail(name, i) {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.|\.$/g, '');
  return `${base}.${i}@demo.yatrahimalaya.local`;
}

function randomPhone() {
  return `+97798${String(randInt(10000000, 99999999))}`;
}

async function ensureHours() {
  const count = await prisma.appointmentSlotRule.count({ where: { active: true } });
  if (count > 0) return;
  const { execSync } = await import('node:child_process');
  execSync('node scripts/seed-appointment-hours.js', { stdio: 'inherit', cwd: process.cwd() });
}

async function main() {
  await ensureHours();
  const want = parseCount();
  const openDays = openDaysNextTwoWeeks();

  // Clear previous demo appointments + linked demo inquiries
  const old = await prisma.appointment.findMany({
    where: { notes: { startsWith: DEMO_TAG } },
    select: { id: true, inquiryId: true },
  });
  const inquiryIds = old.map((o) => o.inquiryId).filter(Boolean);
  await prisma.appointment.deleteMany({ where: { id: { in: old.map((o) => o.id) } } });
  if (inquiryIds.length) {
    await prisma.inquiry.deleteMany({ where: { id: { in: inquiryIds } } });
  }

  const used = new Set();
  const created = [];

  let attempts = 0;
  while (created.length < want && attempts < want * 8) {
    attempts += 1;
    const day = rand(openDays);
    const { h, m } = randomSlotHm();
    const startsAt = ktmWallToUtc(day, h, m);
    const key = startsAt.toISOString();
    if (used.has(key)) continue;
    used.add(key);

    // skip if a real (non-demo) booking already holds the slot
    const clash = await prisma.appointment.findFirst({
      where: {
        startsAt,
        status: { in: ['REQUESTED', 'CONFIRMED'] },
      },
    });
    if (clash) continue;

    const name = rand(NAMES);
    const status = rand(STATUSES);
    const source = rand(SOURCES);
    const noteBody = rand(NOTES);
    const email = slugEmail(name, created.length + 1);
    const phone = randomPhone();
    const endsAt = new Date(startsAt.getTime() + 30 * 60 * 1000);

    const inquiry = await prisma.inquiry.create({
      data: {
        name,
        email,
        phone,
        message: `${DEMO_TAG} Appointment interest — ${noteBody}`,
        landingPath: source === 'CHAT' ? '/chatbot' : '/admin/appointments',
        travelerCountry: rand(['US', 'GB', 'DE', 'FR', 'AU', 'JP', 'NP', 'ES']),
        consentAt: new Date(),
      },
    });

    const appt = await prisma.appointment.create({
      data: {
        name,
        email,
        phone,
        startsAt,
        endsAt,
        status,
        source,
        inquiryId: inquiry.id,
        notes: `${DEMO_TAG} ${noteBody}`,
      },
    });

    created.push({
      id: appt.id,
      when: utcToKtmLabel(startsAt),
      name,
      status,
      source,
    });
  }

  console.log(`\nSeeded ${created.length} demo appointments over ~2 weeks (Asia/Kathmandu):\n`);
  for (const row of created.sort((a, b) => a.when.localeCompare(b.when))) {
    console.log(`  ${row.when}  ${row.status.padEnd(10)}  ${row.source.padEnd(8)}  ${row.name}`);
  }
  console.log('\nView: http://localhost:3000/admin/appointments\n');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
