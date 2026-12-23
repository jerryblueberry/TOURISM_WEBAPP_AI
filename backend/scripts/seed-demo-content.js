/**
 * Fill treks + itinerary + FAQ + departures + translations + sample inquiries
 * so admin UI has complete, consistent demo data.
 *
 * Usage: node scripts/seed-demo-content.js [--dry-run]
 */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { PrismaClient } from '@prisma/client';
import { normalizeDifficulty } from '@tourism/shared';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();
const dryRun = process.argv.includes('--dry-run');

const TREK_PROFILES = {
  'everest-classic-trek': {
    difficulty: 'MODERATE',
    durationDays: 15,
    maxAltitudeM: 5545,
    altitudeGainM: 600,
    priceFrom: 1450,
    pricePrivate: 2100,
    bestMonths: [3, 4, 5, 9, 10, 11],
    groupSizeMin: 2,
    groupSizeMax: 12,
  },
  'manaslu-circuit-trek': {
    difficulty: 'CHALLENGING',
    durationDays: 15,
    maxAltitudeM: 5160,
    altitudeGainM: 700,
    priceFrom: 1650,
    pricePrivate: 2400,
    bestMonths: [3, 4, 5, 9, 10],
    groupSizeMin: 2,
    groupSizeMax: 10,
  },
  'tsum-valley-trek': {
    difficulty: 'MODERATE',
    durationDays: 14,
    maxAltitudeM: 3700,
    altitudeGainM: 450,
    priceFrom: 1250,
    pricePrivate: 1800,
    bestMonths: [3, 4, 5, 9, 10, 11],
    groupSizeMin: 2,
    groupSizeMax: 12,
  },
  'rolwaling-trek': {
    difficulty: 'STRENUOUS',
    durationDays: 16,
    maxAltitudeM: 5755,
    altitudeGainM: 800,
    priceFrom: 1850,
    pricePrivate: 2600,
    bestMonths: [4, 5, 10, 11],
    groupSizeMin: 2,
    groupSizeMax: 8,
  },
  'annapurna-base-camp-trek': {
    difficulty: 'MODERATE',
    durationDays: 11,
    maxAltitudeM: 4130,
    altitudeGainM: 500,
    priceFrom: 990,
    pricePrivate: 1450,
    bestMonths: [3, 4, 5, 9, 10, 11],
    groupSizeMin: 2,
    groupSizeMax: 12,
  },
  'annapurna-circuit-trek': {
    difficulty: 'CHALLENGING',
    durationDays: 14,
    maxAltitudeM: 5416,
    altitudeGainM: 700,
    priceFrom: 1290,
    pricePrivate: 1900,
    bestMonths: [3, 4, 5, 9, 10, 11],
    groupSizeMin: 2,
    groupSizeMax: 12,
  },
  'kala-patthar-cho-la-renjo-trek': {
    difficulty: 'CHALLENGING',
    durationDays: 18,
    maxAltitudeM: 5545,
    altitudeGainM: 800,
    priceFrom: 1890,
    pricePrivate: 2700,
    bestMonths: [3, 4, 5, 9, 10, 11],
    groupSizeMin: 2,
    groupSizeMax: 10,
  },
  'island-peak-climbing-imja-tse': {
    difficulty: 'CHALLENGING',
    durationDays: 18,
    maxAltitudeM: 6189,
    altitudeGainM: 900,
    priceFrom: 2490,
    pricePrivate: 3400,
    bestMonths: [4, 5, 10, 11],
    groupSizeMin: 2,
    groupSizeMax: 8,
  },
  'langtang-valley-trek': {
    difficulty: 'MODERATE',
    durationDays: 10,
    maxAltitudeM: 4984,
    altitudeGainM: 550,
    priceFrom: 890,
    pricePrivate: 1350,
    bestMonths: [3, 4, 5, 9, 10, 11],
    groupSizeMin: 2,
    groupSizeMax: 12,
  },
  'ghorepani-poon-hill-trek': {
    difficulty: 'EASY',
    durationDays: 5,
    maxAltitudeM: 3210,
    altitudeGainM: 350,
    priceFrom: 490,
    pricePrivate: 780,
    bestMonths: [3, 4, 5, 9, 10, 11, 12],
    groupSizeMin: 1,
    groupSizeMax: 14,
  },
  'upper-mustang-trek': {
    difficulty: 'MODERATE',
    durationDays: 14,
    maxAltitudeM: 4200,
    altitudeGainM: 500,
    priceFrom: 2190,
    pricePrivate: 3100,
    bestMonths: [3, 4, 5, 9, 10],
    groupSizeMin: 2,
    groupSizeMax: 10,
  },
};

const DEFAULT_PROFILE = {
  difficulty: 'MODERATE',
  durationDays: 12,
  maxAltitudeM: 4200,
  altitudeGainM: 500,
  priceFrom: 1190,
  pricePrivate: 1750,
  bestMonths: [3, 4, 5, 9, 10, 11],
  groupSizeMin: 2,
  groupSizeMax: 12,
};

const FAQ_TEMPLATES = [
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

function pickAltitude(day) {
  if (day == null) return null;
  if (typeof day.altitude === 'number' && day.altitude > 0) return day.altitude;
  if (day.altitude && typeof day.altitude === 'object') {
    const end = day.altitude.end ?? day.altitude.max ?? day.altitude.start;
    const n = Number(end);
    if (Number.isFinite(n) && n > 0) return Math.round(n);
  }
  if (day.maxAltitude) {
    const n = Number(String(day.maxAltitude).replace(/[^\d]/g, ''));
    if (Number.isFinite(n) && n > 0) return n;
  }
  // Parse last "(2840 m)" style altitude from title
  const title = String(day.title || '');
  const matches = [...title.matchAll(/\((\d{3,5})\s*m\)/gi)];
  if (matches.length) {
    return Number(matches[matches.length - 1][1]);
  }
  return null;
}

function pickMeals(day) {
  if (!day?.meals) return 'B / L / D';
  if (typeof day.meals === 'string' && day.meals.trim()) return day.meals;
  if (Array.isArray(day.meals) && day.meals.length) return day.meals.join(', ');
  if (typeof day.meals === 'object') {
    const parts = [];
    if (day.meals.breakfast?.included || day.meals.breakfast === true) parts.push('B');
    if (day.meals.lunch?.included || day.meals.lunch === true) parts.push('L');
    if (day.meals.dinner?.included || day.meals.dinner === true) parts.push('D');
    return parts.length ? parts.join(' / ') : 'B / L / D';
  }
  return 'B / L / D';
}

function pickAccommodation(day) {
  if (!day?.accommodation) return 'Tea house / lodge';
  if (typeof day.accommodation === 'string' && day.accommodation.trim()) return day.accommodation;
  if (typeof day.accommodation === 'object') {
    const name = day.accommodation.type || day.accommodation.name || day.accommodation.standard;
    if (name && String(name).trim()) return String(name);
  }
  const title = String(day.title || '');
  // City nights only when no trail altitude in the title
  if (/^(flight|arrive|depart)/i.test(title) || (/hotel|airport/i.test(title) && !/\d{3,5}\s*m/i.test(title))) {
    return 'Hotel';
  }
  return 'Tea house / lodge';
}

function frCopy(en, prefix = '[FR] ') {
  if (!en) return null;
  return `${prefix}${en}`;
}

async function upsertTranslation(trekId, locale, field, value) {
  if (value == null || value === '') return;
  if (dryRun) return;
  await prisma.contentTranslation.upsert({
    where: {
      entityType_entityId_locale_field: {
        entityType: 'trek',
        entityId: trekId,
        locale,
        field,
      },
    },
    update: { value: String(value) },
    create: {
      entityType: 'trek',
      entityId: trekId,
      locale,
      field,
      value: String(value),
    },
  });
}

async function seedItineraryFromJson(trek) {
  const days = Array.isArray(trek.itinerary) ? trek.itinerary : [];
  let created = 0;
  for (let i = 0; i < days.length; i++) {
    const d = days[i] || {};
    const dayNumber = Number(d.day || d.dayNumber || i + 1);
    const existing = await prisma.itineraryDay.findFirst({
      where: { trekId: trek.id, dayNumber },
    });
    const title = d.title || `Day ${dayNumber}`;
    const description =
      d.description ||
      (Array.isArray(d.highlights) && d.highlights.length ? d.highlights.join('\n') : null) ||
      d.notes ||
      null;
    const payload = {
      title: String(title).slice(0, 200),
      description,
      altitude: pickAltitude(d),
      distanceKm:
        d.walkingDistance != null && Number(d.walkingDistance) > 0
          ? Number(d.walkingDistance)
          : d.distanceKm != null
            ? Number(d.distanceKm)
            : null,
      accommodation: pickAccommodation(d),
      meals: pickMeals(d),
    };
    if (dryRun) {
      created += 1;
      continue;
    }
    if (existing) {
      await prisma.itineraryDay.update({ where: { id: existing.id }, data: payload });
    } else {
      await prisma.itineraryDay.create({
        data: {
          trekId: trek.id,
          dayNumber,
          ...payload,
        },
      });
    }
    created += 1;
  }
  return created;
}

async function upsertBySlug(model, slug, data) {
  return prisma[model].upsert({
    where: { slug },
    update: data,
    create: { slug, ...data },
  });
}

async function ensureCatalog() {
  const uploadBase = (process.env.PUBLIC_UPLOAD_URL || 'http://localhost:4000/uploads').replace(/\/$/, '');
  const seedImg = (rel) => `${uploadBase}/seed/${rel}`;

  const nepal = await upsertBySlug('country', 'nepal', {
    name: 'Nepal',
    code: 'NP',
    featured: true,
    visible: true,
    status: 'PUBLISHED',
    image: seedImg('countries/nepal.jpg'),
    content: {
      flag: '🇳🇵',
      shortDescription: 'Home of the Himalayas — trekking, peaks, and living culture.',
      description:
        'Nepal offers world-class trekking from Everest to Annapurna, Langtang, Manaslu, and cultural tours across Kathmandu Valley.',
    },
    stats: { regions: 5, treks: 10, tours: 3 },
    meta: {
      seoTitle: 'Nepal Treks & Tours | Yatra Himalaya',
      seoDescription: 'Guided Himalayan adventures in Nepal.',
    },
  });

  // Secondary destination — kept in catalog, not featured on homepage
  const bhutan = await upsertBySlug('country', 'bhutan', {
    name: 'Bhutan',
    code: 'BT',
    featured: false,
    visible: true,
    status: 'PUBLISHED',
    image: seedImg('countries/bhutan.jpg'),
    content: {
      flag: '🇧🇹',
      shortDescription: 'The Thunder Dragon kingdom — culture, trails, and pristine valleys.',
    },
    stats: { regions: 1, treks: 0, tours: 1 },
    meta: { seoTitle: 'Bhutan Tours | Yatra Himalaya' },
  });

  const regionDefs = [
    {
      slug: 'everest-region',
      name: 'Everest Region',
      countryId: nepal.id,
      countryName: 'Nepal',
      featured: true,
      image: seedImg('regions/everest-region.jpg'),
      content: {
        shortDescription: 'Khumbu trails to Everest Base Camp and iconic viewpoints.',
        description:
          'The Everest Region (Khumbu) is Nepal’s classic high-altitude trekking area — Sherpa villages, monasteries, and views of Everest, Lhotse, and Ama Dablam.',
        accessibility: 'difficult',
        altitude: { min: 2800, max: 5545, average: 4000 },
        highlights: ['Everest Base Camp', 'Kala Patthar sunrise', 'Namche Bazaar'],
        bestMonths: [3, 4, 5, 9, 10, 11],
        climate: 'Alpine / cold high altitude',
        stats: { totalTreks: 4 },
      },
    },
    {
      slug: 'annapurna-region',
      name: 'Annapurna Region',
      countryId: nepal.id,
      countryName: 'Nepal',
      featured: true,
      image: seedImg('regions/annapurna-region.jpg'),
      content: {
        shortDescription: 'Diverse trails from Poon Hill and ABC to the classic Circuit and Mustang.',
        description:
          'From rhododendron forests to the Annapurna Sanctuary and Thorong La, this region offers the widest range of trek lengths and difficulties in Nepal.',
        accessibility: 'moderate',
        altitude: { min: 1000, max: 5416, average: 3200 },
        highlights: ['Annapurna Base Camp', 'Thorong La Pass', 'Poon Hill sunrise', 'Gurung villages'],
        bestMonths: [3, 4, 5, 9, 10, 11],
        climate: 'Subtropical foothills to alpine',
        stats: { totalTreks: 4 },
      },
    },
    {
      slug: 'manaslu-region',
      name: 'Manaslu Region',
      countryId: nepal.id,
      countryName: 'Nepal',
      featured: true,
      image: seedImg('regions/manaslu-region.jpg'),
      content: {
        shortDescription: 'Remote restricted-area circuit around Manaslu.',
        description:
          'A quieter alternative to Annapurna Circuit — Buddhist culture, Larkya La, and the sacred Tsum Valley nearby.',
        accessibility: 'difficult',
        altitude: { min: 700, max: 5160, average: 2800 },
        highlights: ['Manaslu Circuit', 'Larkya La', 'Tsum Valley'],
        bestMonths: [3, 4, 5, 9, 10],
        climate: 'Temperate valleys to high alpine',
        stats: { totalTreks: 2 },
      },
    },
    {
      slug: 'langtang-region',
      name: 'Langtang Region',
      countryId: nepal.id,
      countryName: 'Nepal',
      featured: true,
      image: seedImg('regions/langtang-region.jpg'),
      content: {
        shortDescription: 'Closest Himalayan valley trek from Kathmandu — Tamang heritage and alpine lakes.',
        description:
          'Langtang National Park offers glacier views, Kyanjin Gompa, and side trips toward Tserko Ri without a Lukla flight.',
        accessibility: 'moderate',
        altitude: { min: 1400, max: 4984, average: 3500 },
        highlights: ['Langtang Valley', 'Kyanjin Gompa', 'Tserko Ri'],
        bestMonths: [3, 4, 5, 9, 10, 11],
        climate: 'Temperate to alpine',
        stats: { totalTreks: 1 },
      },
    },
    {
      slug: 'kathmandu-valley',
      name: 'Kathmandu Valley',
      countryId: nepal.id,
      countryName: 'Nepal',
      featured: true,
      image: seedImg('regions/kathmandu-valley.jpg'),
      content: {
        shortDescription: 'UNESCO heritage cities, temples, and gateway to the Himalayas.',
        description:
          'Kathmandu, Patan, and Bhaktapur form Nepal’s cultural heart — ideal for day tours before or after a trek.',
        accessibility: 'easy',
        altitude: { min: 1300, max: 2200, average: 1400 },
        highlights: ['Pashupatinath', 'Boudhanath', 'Patan Durbar Square', 'Bhaktapur'],
        bestMonths: [1, 2, 3, 4, 5, 9, 10, 11, 12],
        climate: 'Subtropical highland',
        stats: { totalTreks: 0, totalTours: 2 },
      },
    },
    {
      slug: 'paro-thimphu',
      name: 'Paro & Thimphu',
      countryId: bhutan.id,
      countryName: 'Bhutan',
      featured: false,
      image: seedImg('regions/paro-thimphu.jpg'),
      content: {
        shortDescription: 'Cultural heartland with Tiger’s Nest and the capital’s dzongs.',
        description:
          'Paro Valley and Thimphu combine cliffside temples, traditional architecture, and Bhutan’s living Buddhist culture.',
        accessibility: 'easy',
        altitude: { min: 2300, max: 3120, average: 2500 },
        highlights: ["Tiger's Nest", 'Thimphu dzongs', 'Local crafts'],
        bestMonths: [3, 4, 5, 9, 10, 11],
        climate: 'Cool temperate highland',
        stats: { totalTreks: 0, totalTours: 1 },
      },
    },
  ];

  const regions = {};
  for (const def of regionDefs) {
    const { slug, ...data } = def;
    regions[slug] = await upsertBySlug('region', slug, data);
  }

  const styleDefs = [
    {
      slug: 'trekking-hiking',
      name: 'Trekking & Hiking',
      settings: { category: 'Adventure', showInMenu: true, featured: true, order: 1, icon: 'Mountain' },
      content: { shortDescription: 'Multi-day lodge and tea-house treks across Nepal.' },
    },
    {
      slug: 'peak-climbing',
      name: 'Peak Climbing',
      settings: { category: 'Adventure', showInMenu: true, featured: true, order: 2, icon: 'TrendingUp' },
      content: { shortDescription: '6000m+ climbing objectives with licensed guides.' },
    },
    {
      slug: 'cultural-tours',
      name: 'Cultural Tours',
      settings: { category: 'Cultural', showInMenu: true, featured: true, order: 1, icon: 'Users' },
      content: { shortDescription: 'Temples, villages, and living Himalayan culture.' },
    },
    {
      slug: 'luxury-comfort',
      name: 'Luxury & Comfort',
      settings: { category: 'Comfort', showInMenu: true, order: 1, icon: 'Heart' },
      content: { shortDescription: 'Premium lodges and private guiding.' },
    },
    {
      slug: 'wildlife-nature',
      name: 'Wildlife & Nature',
      settings: { category: 'Nature', showInMenu: true, order: 2, icon: 'Leaf' },
      content: { shortDescription: 'National parks, jungle safaris, and birdlife.' },
    },
  ];

  for (const style of styleDefs) {
    const { slug, ...data } = style;
    await upsertBySlug('travelStyle', slug, { ...data, visible: true, status: 'PUBLISHED' });
  }

  await upsertBySlug('travelInfo', 'nepal-visa-guide', {
    title: 'Nepal Visa Guide',
    category: 'visa',
    visible: true,
    status: 'PUBLISHED',
    sections: [
      {
        title: 'On arrival',
        body: 'Most nationalities can obtain a tourist visa on arrival at Tribhuvan International Airport in Kathmandu.',
      },
    ],
    meta: { description: 'Visa basics for traveling to Nepal.' },
  });

  await upsertBySlug('travelInfo', 'altitude-and-acclimatization', {
    title: 'Altitude & Acclimatization',
    category: 'health',
    visible: true,
    status: 'PUBLISHED',
    sections: [
      {
        title: 'Go slow',
        body: 'Build rest days above 3000 m, hydrate well, and never ascend with altitude symptoms.',
      },
    ],
    meta: { description: 'Stay safe at altitude on Himalayan treks.' },
  });

  await upsertBySlug('travelInfo', 'nepal-trek-permits', {
    title: 'Nepal Trek Permits',
    category: 'permits',
    visible: true,
    status: 'PUBLISHED',
    sections: [
      {
        title: 'Common permits',
        body: 'Most treks need TIMS plus a national park or conservation area permit. Restricted areas (Manaslu, Upper Mustang, Tsum) require additional permits arranged in advance.',
      },
    ],
    meta: { description: 'TIMS, park, and restricted-area permits for Nepal treks.' },
  });

  const trekDefs = [
    {
      slug: 'everest-classic-trek',
      title: 'Everest Classic Trek',
      region: 'everest-region',
      summary: 'The classic trek to Everest Base Camp with Kala Patthar views.',
      travelStyles: ['trekking-hiking'],
      featured: true,
      itinerary: [
        { day: 1, title: 'Arrive Kathmandu (1400 m)', description: 'Airport pickup and trek briefing.' },
        { day: 2, title: 'Fly to Lukla, trek to Phakding (2610 m)', description: 'Scenic flight and first trail day.' },
        { day: 3, title: 'Trek to Namche Bazaar (3440 m)', description: 'Enter Sagarmatha National Park.' },
        { day: 4, title: 'Acclimatization in Namche', description: 'Optional hike to Everest View Hotel.' },
        { day: 5, title: 'Trek toward Tengboche (3860 m)', description: 'Monastery visit and mountain views.' },
      ],
    },
    {
      slug: 'kala-patthar-cho-la-renjo-trek',
      title: 'Kala Patthar Cho La Renjo Trek',
      region: 'everest-region',
      summary: 'EBC plus high passes Cho La and Renjo La for experienced trekkers.',
      travelStyles: ['trekking-hiking'],
      featured: true,
      itinerary: [
        { day: 1, title: 'Arrive Kathmandu', description: 'Briefing and gear check.' },
        { day: 2, title: 'Fly Lukla – Phakding', description: 'Begin Khumbu trail.' },
      ],
    },
    {
      slug: 'island-peak-climbing-imja-tse',
      title: 'Island Peak Climbing (Imja Tse)',
      region: 'everest-region',
      summary: 'Popular 6000m climb combining Khumbu trek and alpine skills.',
      travelStyles: ['peak-climbing', 'trekking-hiking'],
      featured: true,
      itinerary: [
        { day: 1, title: 'Arrive Kathmandu', description: 'Climb briefing and gear check.' },
        { day: 2, title: 'Fly Lukla and trek to Phakding', description: 'Join the Everest trail.' },
      ],
    },
    {
      slug: 'rolwaling-trek',
      title: 'Rolwaling Trek',
      region: 'everest-region',
      summary: 'Remote Rolwaling Valley trek with high passes near the Tibet border.',
      travelStyles: ['trekking-hiking'],
      featured: false,
      itinerary: [
        { day: 1, title: 'Drive toward Dolakha', description: 'Leave Kathmandu for the Rolwaling approach.' },
        { day: 2, title: 'Trek into Rolwaling Valley', description: 'Enter a quieter Himalayan corridor.' },
      ],
    },
    {
      slug: 'annapurna-base-camp-trek',
      title: 'Annapurna Base Camp Trek',
      region: 'annapurna-region',
      summary: 'Short classic trek into the Annapurna Sanctuary.',
      travelStyles: ['trekking-hiking', 'luxury-comfort'],
      featured: true,
      itinerary: [
        { day: 1, title: 'Drive to Nayapul, trek to Ghandruk', description: 'Enter Annapurna foothills.' },
        { day: 2, title: 'Trek to Chhomrong', description: 'Ridge walks and village lodges.' },
      ],
    },
    {
      slug: 'annapurna-circuit-trek',
      title: 'Annapurna Circuit Trek',
      region: 'annapurna-region',
      summary: 'Cross Thorong La (5416 m) on the classic circuit.',
      travelStyles: ['trekking-hiking'],
      featured: true,
      itinerary: [
        { day: 1, title: 'Drive to Besisahar / Bhulbhule', description: 'Start the Marsyangdi valley.' },
        { day: 2, title: 'Trek to Ngadi / Bahundanda', description: 'Rice terraces and river trail.' },
      ],
    },
    {
      slug: 'ghorepani-poon-hill-trek',
      title: 'Ghorepani Poon Hill Trek',
      region: 'annapurna-region',
      summary: 'Short family-friendly trek with sunrise views over Annapurna and Dhaulagiri.',
      travelStyles: ['trekking-hiking'],
      featured: true,
      itinerary: [
        { day: 1, title: 'Drive to Nayapul, trek to Ulleri / Tikhedhunga', description: 'Begin the Modi Khola trail.' },
        { day: 2, title: 'Trek to Ghorepani (2870 m)', description: 'Rhododendron forest and village lodges.' },
        { day: 3, title: 'Poon Hill sunrise (3210 m)', description: 'Dawn panorama, then descend toward Pokhara.' },
      ],
    },
    {
      slug: 'upper-mustang-trek',
      title: 'Upper Mustang Trek',
      region: 'annapurna-region',
      summary: 'Restricted-area trek through the former Kingdom of Lo and arid Tibetan landscape.',
      travelStyles: ['trekking-hiking', 'cultural-tours'],
      featured: false,
      itinerary: [
        { day: 1, title: 'Fly to Jomsom / Kagbeni', description: 'Enter the Mustang corridor.' },
        { day: 2, title: 'Trek toward Lo Manthang', description: 'Desert canyons and cave monasteries.' },
      ],
    },
    {
      slug: 'manaslu-circuit-trek',
      title: 'Manaslu Circuit Trek',
      region: 'manaslu-region',
      summary: 'A remote circuit around the eighth-highest peak on earth.',
      travelStyles: ['trekking-hiking'],
      featured: true,
      itinerary: [
        { day: 1, title: 'Drive to Soti Khola', description: 'Road transfer and trek briefing.' },
        { day: 2, title: 'Trek to Machha Khola (930 m)', description: 'Follow the Budhi Gandaki.' },
      ],
    },
    {
      slug: 'tsum-valley-trek',
      title: 'Tsum Valley Trek',
      region: 'manaslu-region',
      summary: 'Sacred valley trek with monasteries and Tibetan culture.',
      travelStyles: ['trekking-hiking', 'cultural-tours'],
      featured: false,
      itinerary: [
        { day: 1, title: 'Drive to Arughat / Soti Khola', description: 'Begin the Tsum approach.' },
        { day: 2, title: 'Trek into Tsum Valley', description: 'Enter the restricted area.' },
      ],
    },
    {
      slug: 'langtang-valley-trek',
      title: 'Langtang Valley Trek',
      region: 'langtang-region',
      summary: 'Accessible Himalayan valley trek with Tamang culture and Tserko Ri viewpoints.',
      travelStyles: ['trekking-hiking', 'cultural-tours'],
      featured: true,
      itinerary: [
        { day: 1, title: 'Drive to Syabrubesi (1500 m)', description: 'Scenic road from Kathmandu.' },
        { day: 2, title: 'Trek to Lama Hotel (2470 m)', description: 'Follow the Langtang Khola through forest.' },
        { day: 3, title: 'Trek to Langtang / Mundu', description: 'Open valley and rebuilt villages.' },
        { day: 4, title: 'Trek to Kyanjin Gompa (3870 m)', description: 'Glacier views and optional Tserko Ri.' },
      ],
    },
  ];

  for (const def of trekDefs) {
    const region = regions[def.region];
    const profile = { ...DEFAULT_PROFILE, ...(TREK_PROFILES[def.slug] || {}) };
    const trekData = {
      title: def.title,
      summary: def.summary,
      overview: def.summary,
      subtitle: `${profile.durationDays} days · up to ${profile.maxAltitudeM} m`,
      countryId: nepal.id,
      regionId: region.id,
      countryName: 'Nepal',
      regionName: region.name,
      featuredImage: region.image,
      itinerary: def.itinerary,
      travelStyles: def.travelStyles,
      difficulty: profile.difficulty,
      durationDays: profile.durationDays,
      maxAltitudeM: profile.maxAltitudeM,
      altitudeGainM: profile.altitudeGainM,
      priceFrom: profile.priceFrom,
      pricePrivate: profile.pricePrivate,
      currency: 'USD',
      bestMonths: profile.bestMonths,
      groupSizeMin: profile.groupSizeMin,
      groupSizeMax: profile.groupSizeMax,
      featured: def.featured,
      visible: true,
      status: 'PUBLISHED',
      publishedAt: new Date(),
      industry: {
        permits: 'TIMS + national park / restricted area as required',
        safetyPolicy: 'Licensed guides, first-aid kit, evacuation support protocol',
      },
      pricing: {
        currency: 'USD',
        priceFrom: profile.priceFrom,
        privatePrice: profile.pricePrivate,
        priceIncludes: ['Guide', 'Permits', 'Tea-house lodging', 'Breakfast & dinner on trek'],
        priceExcludes: ['International flights', 'Travel insurance', 'Personal expenses', 'Tips'],
      },
      meta: {
        seoTitle: `${def.title} | Yatra Himalaya`,
        seoDescription: def.summary.slice(0, 155),
      },
    };
    await upsertBySlug('trek', def.slug, trekData);
  }

  const tourDefs = [
    {
      slug: 'kathmandu-cultural-tour',
      title: 'Kathmandu Cultural Tour',
      region: 'kathmandu-valley',
      type: 'cultural',
      travelStyles: ['cultural-tours'],
      featured: true,
      heroImage: seedImg('regions/kathmandu-valley.jpg'),
      content: {
        shortDescription: 'UNESCO heritage sites around the Kathmandu Valley in one day.',
        durationDays: 1,
        difficulty: 'EASY',
      },
      pricing: { currency: 'USD', priceFrom: 89 },
    },
    {
      slug: 'pokhara-lakeside-tour',
      title: 'Pokhara Lakeside Tour',
      region: 'annapurna-region',
      type: 'cultural',
      travelStyles: ['cultural-tours', 'luxury-comfort'],
      featured: true,
      heroImage: seedImg('regions/annapurna-region.jpg'),
      content: {
        shortDescription: 'Phewa Lake, Sarangkot sunrise, and Pokhara’s lakeside culture.',
        durationDays: 2,
        difficulty: 'EASY',
      },
      pricing: { currency: 'USD', priceFrom: 149 },
    },
    {
      slug: 'chitwan-wildlife-safari',
      title: 'Chitwan Wildlife Safari',
      region: 'kathmandu-valley',
      type: 'wildlife',
      travelStyles: ['wildlife-nature', 'cultural-tours'],
      featured: true,
      heroImage: seedImg('countries/nepal.jpg'),
      content: {
        shortDescription: 'Jungle safari in Chitwan National Park — rhinos, birds, and Tharu culture.',
        durationDays: 3,
        difficulty: 'EASY',
      },
      pricing: { currency: 'USD', priceFrom: 320 },
    },
    {
      slug: 'bhutan-cultural-highlights',
      title: 'Bhutan Cultural Highlights',
      region: 'paro-thimphu',
      countryId: bhutan.id,
      type: 'cultural',
      travelStyles: ['cultural-tours', 'luxury-comfort'],
      featured: false,
      heroImage: seedImg('regions/paro-thimphu.jpg'),
      content: {
        shortDescription: 'Paro, Thimphu, and Tiger’s Nest with private guiding.',
        durationDays: 6,
        difficulty: 'MODERATE',
      },
      pricing: { currency: 'USD', priceFrom: 1890 },
    },
  ];

  for (const tour of tourDefs) {
    const region = regions[tour.region];
    await upsertBySlug('tour', tour.slug, {
      title: tour.title,
      countryId: tour.countryId || nepal.id,
      regionId: region.id,
      type: tour.type,
      travelStyles: tour.travelStyles,
      heroImage: tour.heroImage,
      content: tour.content,
      pricing: tour.pricing,
      featured: tour.featured,
      visible: true,
      status: 'PUBLISHED',
      meta: {
        seoTitle: `${tour.title} | Yatra Himalaya`,
        seoDescription: tour.content.shortDescription,
      },
    });
  }

  const menuRoots = [
    { title: 'Destinations', slug: 'destinations', type: 'destinations', href: '/destinations', sortOrder: 1 },
    { title: 'Travel Styles', slug: 'styles', type: 'styles', href: '/styles', sortOrder: 2 },
    { title: 'About', slug: 'about', type: 'company', href: '/about', sortOrder: 3 },
    { title: 'Travel Info', slug: 'travel-info', type: 'travel-info', href: '/travel-info', sortOrder: 4 },
  ];
  for (const item of menuRoots) {
    const existing = await prisma.menuItem.findFirst({ where: { slug: item.slug, parentId: null } });
    if (existing) {
      await prisma.menuItem.update({ where: { id: existing.id }, data: { ...item, visible: true } });
    } else {
      await prisma.menuItem.create({ data: { ...item, visible: true } });
    }
  }

  console.log(
    `Catalog upserted: Nepal-focused (${trekDefs.length} treks, ${tourDefs.filter((t) => !t.countryId || t.countryId === nepal.id).length} Nepal tours)`
  );
}

async function main() {
  const company = await prisma.companySettings.findUnique({ where: { id: 'company' } });
  if (!company) throw new Error('Company settings missing — run db:seed first');

  if (!dryRun) await ensureCatalog();

  const treks = await prisma.trek.findMany();
  let enriched = 0;
  let days = 0;
  let faqs = 0;
  let departures = 0;
  let translations = 0;

  for (const trek of treks) {
    const profile = { ...DEFAULT_PROFILE, ...(TREK_PROFILES[trek.slug] || {}) };
    const content = trek.content && typeof trek.content === 'object' ? trek.content : {};
    const pricing = trek.pricing && typeof trek.pricing === 'object' ? trek.pricing : {};

    const difficulty =
      trek.difficulty ||
      normalizeDifficulty(content.difficulty) ||
      profile.difficulty;

    const summary =
      trek.summary ||
      content.shortDescription ||
      content.summary ||
      `${trek.title} — a guided Himalayan adventure with Yatra Himalaya.`;

    const overview =
      trek.overview ||
      content.overview ||
      content.description ||
      summary;

    const subtitle =
      trek.subtitle ||
      content.subtitle ||
      `${profile.durationDays} days · up to ${profile.maxAltitudeM} m`;

    const data = {
      subtitle,
      summary,
      overview,
      difficulty,
      durationDays: trek.durationDays || profile.durationDays,
      maxAltitudeM: trek.maxAltitudeM || profile.maxAltitudeM,
      altitudeGainM: trek.altitudeGainM || profile.altitudeGainM,
      priceFrom:
        trek.priceFrom && trek.priceFrom > 0 ? trek.priceFrom : profile.priceFrom,
      pricePrivate:
        trek.pricePrivate && trek.pricePrivate > 0 ? trek.pricePrivate : profile.pricePrivate,
      currency: trek.currency || pricing.currency || 'USD',
      bestMonths: trek.bestMonths?.length ? trek.bestMonths : profile.bestMonths,
      groupSizeMin: trek.groupSizeMin || profile.groupSizeMin,
      groupSizeMax: trek.groupSizeMax || profile.groupSizeMax,
      industry: {
        ...(typeof trek.industry === 'object' ? trek.industry : {}),
        permits: 'TIMS + national park / restricted area as required',
        permitFees: 'Included in package price',
        acclimatization: 'Built-in rest / acclimatization days on higher itineraries',
        dailyAltitudeGain: profile.altitudeGainM,
        cancellationPolicy: 'Flexible date change up to 30 days before departure (terms apply)',
        safetyPolicy: 'Licensed guides, first-aid kit, evacuation support protocol',
        bestSeason: profile.bestMonths,
      },
      pricing: {
        ...pricing,
        currency: 'USD',
        priceFrom: trek.priceFrom && trek.priceFrom > 0 ? trek.priceFrom : profile.priceFrom,
        privatePrice: profile.pricePrivate,
        priceIncludes: pricing.priceIncludes?.length
          ? pricing.priceIncludes
          : ['Guide', 'Permits', 'Tea-house lodging', 'Breakfast & dinner on trek'],
        priceExcludes: pricing.priceExcludes?.length
          ? pricing.priceExcludes
          : ['International flights', 'Travel insurance', 'Personal expenses', 'Tips'],
      },
      meta: {
        ...(typeof trek.meta === 'object' ? trek.meta : {}),
        seoTitle: trek.meta?.seoTitle || `${trek.title} | Yatra Himalaya`,
        seoDescription:
          trek.meta?.seoDescription ||
          String(summary).slice(0, 155),
      },
      status: trek.status || 'PUBLISHED',
      publishedAt: trek.publishedAt || new Date(),
      visible: true,
    };

    if (!dryRun) {
      await prisma.trek.update({ where: { id: trek.id }, data });
    }
    enriched += 1;

    days += await seedItineraryFromJson(trek);

    // FAQs
    for (let i = 0; i < FAQ_TEMPLATES.length; i++) {
      const faq = FAQ_TEMPLATES[i];
      const existing = await prisma.faq.findFirst({
        where: { trekId: trek.id, question: faq.question },
      });
      if (!existing && !dryRun) {
        await prisma.faq.create({
          data: {
            trekId: trek.id,
            question: faq.question,
            answer: faq.answer,
            sortOrder: i,
          },
        });
        faqs += 1;
      }
    }

    // Departures (next 3 months-ish)
    const depCount = await prisma.departure.count({ where: { trekId: trek.id } });
    if (depCount === 0 && !dryRun) {
      const base = new Date();
      for (const offset of [21, 45, 75]) {
        const start = new Date(base);
        start.setDate(start.getDate() + offset);
        await prisma.departure.create({
          data: {
            trekId: trek.id,
            startDate: start,
            seats: 12,
            seatsLeft: 8,
            price: data.priceFrom,
            currency: 'USD',
            status: 'OPEN',
          },
        });
        departures += 1;
      }
    }

    // Locale prose
    const fieldsEn = {
      title: trek.title,
      subtitle: data.subtitle,
      summary: data.summary,
      overview: data.overview,
      seoTitle: data.meta.seoTitle,
      seoDescription: data.meta.seoDescription,
    };
    for (const [field, value] of Object.entries(fieldsEn)) {
      await upsertTranslation(trek.id, 'en', field, value);
      translations += 1;
    }
    for (const [field, value] of Object.entries(fieldsEn)) {
      await upsertTranslation(trek.id, 'fr', field, frCopy(value));
      translations += 1;
    }
  }

  // Sample inquiries
  const firstTrek = treks[0];
  const inquiryCount = await prisma.inquiry.count();
  if (inquiryCount === 0 && firstTrek && !dryRun) {
    await prisma.inquiry.createMany({
      data: [
        {
          trekId: firstTrek.id,
          name: 'Alex Morgan',
          email: 'alex.demo@example.com',
          phone: '+1 555 0100',
          message: 'Interested in a March departure for 2 people. Do you have availability?',
          status: 'NEW',
          travelerCountry: 'United States',
          landingPath: `/${firstTrek.slug}`,
          utmSource: 'google',
          utmMedium: 'organic',
          consentAt: new Date(),
        },
        {
          trekId: firstTrek.id,
          name: 'Sophie Laurent',
          email: 'sophie.demo@example.com',
          phone: '+33 6 00 00 00 00',
          message: 'Bonjour — looking for a private guide option in autumn.',
          status: 'CONTACTED',
          travelerCountry: 'France',
          landingPath: `/${firstTrek.slug}`,
          utmSource: 'instagram',
          utmMedium: 'social',
          whatsappClicked: true,
          consentAt: new Date(),
        },
        {
          name: 'Walk-in WhatsApp',
          email: 'whatsapp@track.local',
          status: 'CLOSED',
          whatsappClicked: true,
          landingPath: '/',
        },
      ],
    });
  }

  console.log({
    dryRun,
    treks: treks.length,
    enriched,
    itineraryDaysUpserted: days,
    faqsCreated: faqs,
    departuresCreated: departures,
    translationWrites: translations,
  });
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
