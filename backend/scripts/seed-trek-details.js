/**
 * Enrich trek detail fields the public page + admin forms expect:
 * content.highlights, content.faq, full itinerary JSON (+ itineraryDays), overview.
 *
 * Usage: node scripts/seed-trek-details.js
 */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { PrismaClient } from '@prisma/client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();

const FAQ = [
  {
    question: 'What is included in the trek price?',
    answer:
      'Permits, licensed guide, porters as listed, twin-share tea-house lodging, breakfast and dinner on trek, and airport transfers in Kathmandu.',
  },
  {
    question: 'How fit do I need to be?',
    answer:
      'You should be comfortable walking 5–7 hours on consecutive days with a daypack. We share a prep plan after booking.',
  },
  {
    question: 'When is the best season?',
    answer:
      'Spring (Mar–May) and autumn (Sep–Nov) offer the most stable weather and clearest mountain views.',
  },
  {
    question: 'Can you arrange a private departure?',
    answer:
      'Yes. Private and small-group dates are available year-round subject to permits and lodge availability.',
  },
];

const RICH = {
  'everest-classic-trek': {
    overview:
      'Follow the classic Khumbu trail to Everest Base Camp with acclimatization in Namche and Dingboche, then climb Kala Patthar (5545 m) for sunrise over Everest, Lhotse, and Nuptse. Tea-house lodging, licensed guides, and carefully paced altitude gain.',
    highlights: [
      'Everest Base Camp (5364 m)',
      'Kala Patthar sunrise (5545 m)',
      'Namche Bazaar & Everest View Hotel',
      'Tengboche Monastery',
      'Sherpa culture in the Khumbu',
    ],
    itinerary: [
      { day: 1, title: 'Arrive Kathmandu (1400 m)', description: 'Airport pickup, hotel check-in, trek briefing and gear check.', altitude: 1400, accommodation: 'Hotel', meals: 'Welcome dinner' },
      { day: 2, title: 'Fly to Lukla, trek to Phakding (2610 m)', description: 'Scenic mountain flight to Lukla; gentle trail along the Dudh Koshi.', altitude: 2610, distanceKm: 8, accommodation: 'Tea house', meals: 'B / L / D' },
      { day: 3, title: 'Trek to Namche Bazaar (3440 m)', description: 'Enter Sagarmatha National Park; steep climb into Namche.', altitude: 3440, distanceKm: 10, accommodation: 'Tea house', meals: 'B / L / D' },
      { day: 4, title: 'Acclimatization in Namche', description: 'Optional hike to Everest View Hotel / Khumjung; overnight Namche.', altitude: 3440, accommodation: 'Tea house', meals: 'B / L / D' },
      { day: 5, title: 'Trek to Tengboche (3860 m)', description: 'Trail via Phunki Tenga; visit Tengboche Monastery.', altitude: 3860, distanceKm: 10, accommodation: 'Tea house', meals: 'B / L / D' },
      { day: 6, title: 'Trek to Dingboche (4410 m)', description: 'Cross the Imja Khola; open alpine valley to Dingboche.', altitude: 4410, distanceKm: 11, accommodation: 'Tea house', meals: 'B / L / D' },
      { day: 7, title: 'Acclimatization in Dingboche', description: 'Optional hike toward Nangkartshang Peak for views of Ama Dablam and Makalu.', altitude: 4410, accommodation: 'Tea house', meals: 'B / L / D' },
      { day: 8, title: 'Trek to Lobuche (4910 m)', description: 'Pass Thukla memorials; enter the high Khumbu.', altitude: 4910, distanceKm: 8, accommodation: 'Tea house', meals: 'B / L / D' },
      { day: 9, title: 'Lobuche – Gorak Shep – Everest Base Camp – Gorak Shep', description: 'Reach EBC (5364 m), return to Gorak Shep for the night.', altitude: 5364, distanceKm: 12, accommodation: 'Tea house', meals: 'B / L / D' },
      { day: 10, title: 'Kala Patthar (5545 m) – descend to Pheriche', description: 'Pre-dawn climb for Everest sunrise, then descend.', altitude: 5545, distanceKm: 13, accommodation: 'Tea house', meals: 'B / L / D' },
      { day: 11, title: 'Trek to Namche Bazaar', description: 'Long descent through Tengboche / Phunki back to Namche.', altitude: 3440, distanceKm: 14, accommodation: 'Tea house', meals: 'B / L / D' },
      { day: 12, title: 'Trek to Lukla', description: 'Final trail day along the Dudh Koshi to Lukla.', altitude: 2860, distanceKm: 15, accommodation: 'Tea house', meals: 'B / L / D' },
      { day: 13, title: 'Fly Lukla – Kathmandu', description: 'Morning flight to Kathmandu; free afternoon.', altitude: 1400, accommodation: 'Hotel', meals: 'B' },
      { day: 14, title: 'Buffer / Kathmandu free day', description: 'Weather buffer for Lukla flights; optional heritage sightseeing.', altitude: 1400, accommodation: 'Hotel', meals: 'B' },
      { day: 15, title: 'Departure', description: 'Airport transfer for your international flight.', altitude: 1400, accommodation: '—', meals: 'B' },
    ],
  },
  'annapurna-base-camp-trek': {
    overview:
      'A shorter classic into the Annapurna Sanctuary — rhododendron forests, Gurung villages, and a 360° amphitheatre of peaks at Annapurna Base Camp (4130 m).',
    highlights: ['Annapurna Base Camp', 'Machhapuchhre Base Camp', 'Gurung villages', 'Hot springs at Jhinu'],
    itinerary: [
      { day: 1, title: 'Drive to Nayapul, trek to Ghandruk / Tikhedhunga', description: 'Leave Pokhara for the Modi Khola trail.', altitude: 1940, meals: 'B / L / D', accommodation: 'Tea house' },
      { day: 2, title: 'Trek to Chhomrong', description: 'Stone steps and ridge walks through villages.', altitude: 2170, meals: 'B / L / D', accommodation: 'Tea house' },
      { day: 3, title: 'Trek to Bamboo / Dovan', description: 'Enter the Modi Khola gorge toward the sanctuary.', altitude: 2600, meals: 'B / L / D', accommodation: 'Tea house' },
      { day: 4, title: 'Trek to Deurali / MBC', description: 'Alpine scrub and first close views of Hiunchuli.', altitude: 3700, meals: 'B / L / D', accommodation: 'Tea house' },
      { day: 5, title: 'Annapurna Base Camp (4130 m) and descend', description: 'Sunrise at ABC, then start the descent.', altitude: 4130, meals: 'B / L / D', accommodation: 'Tea house' },
      { day: 6, title: 'Descend toward Jhinu / Chhomrong', description: 'Optional hot springs; celebrate the sanctuary.', altitude: 1780, meals: 'B / L / D', accommodation: 'Tea house' },
      { day: 7, title: 'Trek out and drive to Pokhara', description: 'Return to the roadhead and transfer to lakeside Pokhara.', altitude: 820, meals: 'B / L', accommodation: 'Hotel' },
    ],
  },
  'langtang-valley-trek': {
    overview:
      'The closest Himalayan valley trek from Kathmandu — Tamang heritage, rebuilt villages, Kyanjin Gompa, and optional Tserko Ri (4984 m) without a Lukla flight.',
    highlights: ['Langtang Valley', 'Kyanjin Gompa', 'Tserko Ri viewpoint', 'Tamang culture'],
    itinerary: [
      { day: 1, title: 'Drive to Syabrubesi (1500 m)', description: 'Scenic road from Kathmandu along the Trishuli.', altitude: 1500, meals: 'B / L / D', accommodation: 'Tea house' },
      { day: 2, title: 'Trek to Lama Hotel (2470 m)', description: 'Follow the Langtang Khola through forest.', altitude: 2470, meals: 'B / L / D', accommodation: 'Tea house' },
      { day: 3, title: 'Trek to Langtang / Mundu', description: 'Open valley and rebuilt villages after 2015.', altitude: 3430, meals: 'B / L / D', accommodation: 'Tea house' },
      { day: 4, title: 'Trek to Kyanjin Gompa (3870 m)', description: 'Glacier views; explore the monastery area.', altitude: 3870, meals: 'B / L / D', accommodation: 'Tea house' },
      { day: 5, title: 'Explore / optional Tserko Ri', description: 'Acclimatization day with optional high viewpoint.', altitude: 4984, meals: 'B / L / D', accommodation: 'Tea house' },
      { day: 6, title: 'Descend toward Lama Hotel', description: 'Retrace the valley trail.', altitude: 2470, meals: 'B / L / D', accommodation: 'Tea house' },
      { day: 7, title: 'Trek to Syabrubesi, drive Kathmandu', description: 'Final trail morning and road return.', altitude: 1400, meals: 'B / L', accommodation: 'Hotel' },
    ],
  },
};

async function syncItineraryDays(trekId, itinerary) {
  for (const day of itinerary) {
    const dayNumber = Number(day.day);
    const existing = await prisma.itineraryDay.findFirst({ where: { trekId, dayNumber } });
    const payload = {
      title: String(day.title || `Day ${dayNumber}`).slice(0, 200),
      description: day.description || null,
      altitude: day.altitude != null ? Number(day.altitude) : null,
      distanceKm: day.distanceKm != null ? Number(day.distanceKm) : null,
      accommodation: day.accommodation || 'Tea house / lodge',
      meals: day.meals || 'B / L / D',
    };
    if (existing) {
      await prisma.itineraryDay.update({ where: { id: existing.id }, data: payload });
    } else {
      await prisma.itineraryDay.create({ data: { trekId, dayNumber, ...payload } });
    }
  }
}

async function syncFaqs(trekId) {
  for (let i = 0; i < FAQ.length; i++) {
    const faq = FAQ[i];
    const existing = await prisma.faq.findFirst({ where: { trekId, question: faq.question } });
    if (existing) {
      await prisma.faq.update({ where: { id: existing.id }, data: { answer: faq.answer, sortOrder: i } });
    } else {
      await prisma.faq.create({
        data: { trekId, question: faq.question, answer: faq.answer, sortOrder: i },
      });
    }
  }
}

async function main() {
  const treks = await prisma.trek.findMany({ where: { deletedAt: null } });
  let updated = 0;

  for (const trek of treks) {
    const rich = RICH[trek.slug] || {};
    const content =
      trek.content && typeof trek.content === 'object' && !Array.isArray(trek.content)
        ? { ...trek.content }
        : {};

    content.faq = FAQ;
    content.highlights = rich.highlights || content.highlights || [
      `${trek.title} highlights`,
      'Licensed local guides',
      'Tea-house lodging',
      'Careful altitude pacing',
    ];
    content.shortDescription = trek.summary || content.shortDescription;
    content.overview = rich.overview || trek.overview || content.overview;
    content.description = rich.overview || trek.overview || content.description;

    const itinerary = rich.itinerary || (Array.isArray(trek.itinerary) && trek.itinerary.length ? trek.itinerary : null);

    await prisma.trek.update({
      where: { id: trek.id },
      data: {
        content,
        overview: rich.overview || trek.overview,
        ...(itinerary ? { itinerary } : {}),
        visible: true,
        status: 'PUBLISHED',
      },
    });

    if (itinerary) await syncItineraryDays(trek.id, itinerary);
    await syncFaqs(trek.id);
    updated += 1;
    console.log('enriched', trek.slug, itinerary ? `${itinerary.length} days` : 'faq/highlights only');
  }

  console.log(`Done. Updated ${updated} treks.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
