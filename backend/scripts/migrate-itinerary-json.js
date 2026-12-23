/**
 * Expand/contract helper: Trek.itinerary JSON → ItineraryDay rows (idempotent).
 * Usage: node scripts/migrate-itinerary-json.js [--dry-run]
 */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { PrismaClient } from '@prisma/client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });
const prisma = new PrismaClient();
const dryRun = process.argv.includes('--dry-run');

async function main() {
  const treks = await prisma.trek.findMany();
  let created = 0;
  for (const trek of treks) {
    const days = Array.isArray(trek.itinerary) ? trek.itinerary : [];
    for (let i = 0; i < days.length; i++) {
      const d = days[i] || {};
      const dayNumber = Number(d.day || d.dayNumber || i + 1);
      const existing = await prisma.itineraryDay.findFirst({
        where: { trekId: trek.id, dayNumber },
      });
      if (existing) continue;
      if (dryRun) {
        created += 1;
        continue;
      }
      await prisma.itineraryDay.create({
        data: {
          tenantId: trek.tenantId,
          trekId: trek.id,
          dayNumber,
          title: d.title || `Day ${dayNumber}`,
          description: d.description || d.activities?.join?.('\n') || null,
          altitude: d.altitude ? Number(d.altitude) : null,
          distanceKm: d.distance ? Number(d.distance) : null,
          accommodation: d.accommodation || null,
          meals: Array.isArray(d.meals) ? d.meals.join(', ') : d.meals || null,
        },
      });
      created += 1;
    }
  }
  console.log({ created, dryRun });
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
