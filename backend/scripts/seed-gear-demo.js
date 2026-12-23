import { prisma } from '../src/lib/prisma.js';

const KIT = [
  {
    slug: 'down-jacket',
    title: 'Down jacket',
    description: 'Warm insulated jacket for high camps and cold mornings.',
    category: 'CLOTHING',
    sizes: ['S', 'M', 'L', 'XL'],
    dailyRate: 3,
    deposit: 40,
    stockQty: 12,
    sortOrder: 1,
  },
  {
    slug: 'sleeping-bag-minus-15',
    title: 'Sleeping bag (−15°C)',
    description: 'Four-season sleeping bag suitable for teahouse treks.',
    category: 'SLEEPING',
    sizes: [],
    dailyRate: 4,
    deposit: 50,
    stockQty: 15,
    sortOrder: 2,
  },
  {
    slug: 'trekking-poles',
    title: 'Trekking poles (pair)',
    description: 'Adjustable aluminium poles with wrist straps.',
    category: 'TREKKING',
    sizes: [],
    dailyRate: 2,
    deposit: 20,
    stockQty: 20,
    sortOrder: 3,
  },
  {
    slug: 'trekking-boots',
    title: 'Trekking boots',
    description: 'Waterproof mid-cut boots. Please confirm EU size.',
    category: 'FOOTWEAR',
    sizes: ['38', '39', '40', '41', '42', '43', '44', '45'],
    dailyRate: 3,
    deposit: 40,
    stockQty: 10,
    sortOrder: 4,
  },
  {
    slug: 'duffel-bag',
    title: 'Duffel bag 80L',
    description: 'Porter duffel for trek luggage.',
    category: 'ACCESSORY',
    sizes: [],
    dailyRate: 1.5,
    deposit: 15,
    stockQty: 18,
    sortOrder: 5,
  },
  {
    slug: 'crampons',
    title: 'Crampons',
    description: 'Strap-on crampons for icy passes. Fitting at the office.',
    category: 'CLIMBING',
    sizes: ['M', 'L'],
    dailyRate: 4,
    deposit: 40,
    stockQty: 8,
    sortOrder: 6,
  },
  {
    slug: 'headlamp',
    title: 'Headlamp',
    description: 'LED headlamp with spare batteries on request.',
    category: 'ACCESSORY',
    sizes: [],
    dailyRate: 1,
    deposit: 10,
    stockQty: 20,
    sortOrder: 7,
  },
  {
    slug: 'gaiters',
    title: 'Gaiters',
    description: 'Snow gaiters for winter or high-pass crossings.',
    category: 'CLOTHING',
    sizes: ['M', 'L'],
    dailyRate: 1.5,
    deposit: 15,
    stockQty: 10,
    sortOrder: 8,
  },
];

async function main() {
  for (const item of KIT) {
    await prisma.gearItem.upsert({
      where: { slug: item.slug },
      update: {
        title: item.title,
        description: item.description,
        category: item.category,
        sizes: item.sizes,
        dailyRate: item.dailyRate,
        deposit: item.deposit,
        stockQty: item.stockQty,
        sortOrder: item.sortOrder,
        status: 'PUBLISHED',
        visible: true,
        currency: 'USD',
      },
      create: {
        ...item,
        currency: 'USD',
        status: 'PUBLISHED',
        visible: true,
      },
    });
  }
  console.log(`Seeded ${KIT.length} gear rental items`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
