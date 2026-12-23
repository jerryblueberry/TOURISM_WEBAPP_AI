/**
 * Seed default Yatra Himalaya office hours (Sun–Fri, 10:00–17:00 NPT, 30 min).
 * Idempotent: replaces active default rules labeled "default-office".
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DAYS = [
  { weekday: 0, label: 'Sunday' },
  { weekday: 1, label: 'Monday' },
  { weekday: 2, label: 'Tuesday' },
  { weekday: 3, label: 'Wednesday' },
  { weekday: 4, label: 'Thursday' },
  { weekday: 5, label: 'Friday' },
  // Saturday closed
];

async function main() {
  await prisma.appointmentSlotRule.deleteMany({
    where: { label: 'default-office' },
  });

  for (const day of DAYS) {
    await prisma.appointmentSlotRule.create({
      data: {
        weekday: day.weekday,
        startTime: '10:00',
        endTime: '17:00',
        slotMinutes: 30,
        capacity: 1,
        timezone: 'Asia/Kathmandu',
        active: true,
        label: 'default-office',
      },
    });
  }

  const count = await prisma.appointmentSlotRule.count({ where: { active: true } });
  console.log(`Seeded office hours: ${count} active rules (Sun–Fri 10:00–17:00 Asia/Kathmandu)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
