import { prisma } from '../../lib/prisma.js';
import { canonicalCategory } from '../travelStyles/travelStyle.mapper.js';
import { categoryRank, getCategoryOrder } from './menu.admin.js';

const STYLE_CATEGORY_ICONS = {
  Cultural: 'Users',
  Adventure: 'Mountain',
  Comfort: 'Heart',
  Specialty: 'Star',
  Premium: 'Sparkles',
  Group: 'Users',
  Nature: 'Leaf',
  'Family Adventure': 'Heart',
  Other: 'Star',
};

function difficultyLabel(value) {
  if (!value) return null;
  return String(value)
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function normalizeCategory(raw) {
  if (!raw || typeof raw !== 'string') return 'Other';
  const trimmed = raw.trim();
  if (!trimmed) return 'Other';
  // Known style categories keep their exact spelling ("Family Adventure"); anything else is title-cased.
  return canonicalCategory(trimmed) || trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}

/** The destinations menu only shows the French name. Full country translations are tens of KB. */
function menuNameTranslation(translations) {
  const name = translations?.fr?.name;
  return name ? { fr: { name } } : {};
}

/** Nested destinations mega-menu payload for CompactAppealingNavbar. */
export async function buildDestinationsMenu() {
  const [countries, regions, treks, tours] = await Promise.all([
    prisma.country.findMany({
      where: { visible: true },
      orderBy: [{ featured: 'desc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        slug: true,
        code: true,
        featured: true,
        image: true,
        content: true,
        translations: true,
      },
    }),
    prisma.region.findMany({
      where: { visible: true },
      orderBy: [{ featured: 'desc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        slug: true,
        countryId: true,
        featured: true,
        image: true,
        content: true,
        translations: true,
      },
    }),
    prisma.trek.findMany({
      where: { visible: true, deletedAt: null },
      select: {
        id: true,
        title: true,
        slug: true,
        countryId: true,
        regionId: true,
        difficulty: true,
        durationDays: true,
        priceFrom: true,
        featured: true,
        featuredImage: true,
      },
      orderBy: [{ featured: 'desc' }, { title: 'asc' }],
    }),
    prisma.tour.findMany({
      where: { visible: true },
      select: {
        id: true,
        title: true,
        slug: true,
        countryId: true,
        regionId: true,
        pricing: true,
        featured: true,
        heroImage: true,
        content: true,
      },
      orderBy: [{ featured: 'desc' }, { title: 'asc' }],
    }),
  ]);

  const regionsByCountry = new Map();
  for (const region of regions) {
    if (!regionsByCountry.has(region.countryId)) regionsByCountry.set(region.countryId, []);
    regionsByCountry.get(region.countryId).push(region);
  }

  const treksByRegion = new Map();
  const toursByRegion = new Map();
  for (const trek of treks) {
    if (!trek.regionId) continue;
    if (!treksByRegion.has(trek.regionId)) treksByRegion.set(trek.regionId, []);
    treksByRegion.get(trek.regionId).push(trek);
  }
  for (const tour of tours) {
    if (!tour.regionId) continue;
    if (!toursByRegion.has(tour.regionId)) toursByRegion.set(tour.regionId, []);
    toursByRegion.get(tour.regionId).push(tour);
  }

  return countries
    .map((country) => {
      const countryRegions = regionsByCountry.get(country.id) || [];
      const regionPayload = countryRegions.map((region) => {
        const regionTreks = treksByRegion.get(region.id) || [];
        const regionTours = toursByRegion.get(region.id) || [];
        const items = [
          ...regionTreks.slice(0, 4).map((trek) => ({
            id: trek.id,
            title: trek.title,
            slug: trek.slug,
            type: 'trek',
            href: `/${country.slug}/${region.slug}/${trek.slug}`,
            difficulty: difficultyLabel(trek.difficulty) || 'N/A',
            duration: trek.durationDays || 0,
            price: trek.priceFrom || null,
            featured: Boolean(trek.featured),
            image: trek.featuredImage || null,
          })),
          ...regionTours.slice(0, 2).map((tour) => {
            const pricing = tour.pricing && typeof tour.pricing === 'object' ? tour.pricing : {};
            const content = tour.content && typeof tour.content === 'object' ? tour.content : {};
            return {
              id: tour.id,
              title: tour.title,
              slug: tour.slug,
              type: 'tour',
              href: `/tours/${tour.slug}`,
              difficulty: difficultyLabel(content.difficulty) || 'N/A',
              duration: Number(content.durationDays || content.duration || 0) || 0,
              price: pricing.priceFrom || pricing.from || null,
              featured: Boolean(tour.featured),
              image: tour.heroImage || null,
            };
          }),
        ];

        return {
          id: region.id,
          name: region.name,
          title: region.name,
          slug: region.slug,
          href: `/${country.slug}/${region.slug}`,
          description:
            (typeof region.content === 'object' && region.content?.shortDescription) ||
            `Explore ${region.name}`,
          trekCount: regionTreks.length,
          tourCount: regionTours.length,
          featured: Boolean(region.featured),
          image: region.image || null,
          translations: menuNameTranslation(region.translations),
          items,
        };
      });

      const totalTreks = regionPayload.reduce((n, r) => n + r.trekCount, 0);
      const totalTours = regionPayload.reduce((n, r) => n + r.tourCount, 0);
      const content = country.content && typeof country.content === 'object' ? country.content : {};

      return {
        id: country.id,
        name: country.name,
        title: country.name,
        slug: country.slug,
        flag: content.flag || (country.code === 'NP' ? '🇳🇵' : '🏔️'),
        image: country.image || null,
        description: content.shortDescription || content.description || null,
        featured: Boolean(country.featured),
        totalRegions: regionPayload.length,
        totalTreks,
        totalTours,
        regions: regionPayload,
        translations: menuNameTranslation(country.translations),
      };
    })
    .filter((c) => c.regions.length > 0);
}

/** Travel styles / company / travel-info dropdown categories. */
export async function buildDropdownMenu(type) {
  if (type === 'company') {
    return [
      {
        category: 'Company Information',
        icon: 'BookOpen',
        items: [
          {
            title: 'Our Team',
            href: '/about/team',
            description: 'Meet our expert mountain guides',
            icon: 'Users',
          },
          {
            title: 'Legal Documents',
            href: '/about/legal',
            description: 'Company registration & certifications',
            icon: 'FileText',
          },
          {
            title: 'Terms & Conditions',
            href: '/about/terms',
            description: 'Booking terms and policies',
            icon: 'FileText',
          },
          {
            title: 'Safety and Security',
            href: '/about/safety',
            description: 'Our commitment to your safety',
            icon: 'Shield',
          },
        ],
      },
    ];
  }

  if (type === 'styles') {
    const styles = await prisma.travelStyle.findMany({
      where: { visible: true, status: 'PUBLISHED' },
      orderBy: { name: 'asc' },
    });

    const treks = await prisma.trek.findMany({
      where: { visible: true, deletedAt: null },
      select: { travelStyles: true },
    });

    const countBySlug = new Map();
    for (const trek of treks) {
      for (const slug of trek.travelStyles || []) {
        countBySlug.set(slug, (countBySlug.get(slug) || 0) + 1);
      }
    }

    const byCategory = new Map();
    for (const style of styles) {
      const settings = style.settings && typeof style.settings === 'object' ? style.settings : {};
      if (settings.showInMenu === false) continue;
      const category = normalizeCategory(settings.category || style.content?.category || 'Adventure');
      if (!byCategory.has(category)) byCategory.set(category, []);
      const trekCount = countBySlug.get(style.slug) || 0;
      byCategory.get(category).push({
        title: style.name,
        slug: style.slug,
        href: `/styles/${style.slug}`,
        description:
          (typeof style.content === 'object' && (style.content.shortDescription || style.content.description)) ||
          `Explore ${style.name}`,
        icon: settings.icon || 'Star',
        badge: trekCount > 0 ? `${trekCount} treks` : null,
        featured: Boolean(settings.featured),
        order: Number(settings.order || 0),
        categoryOrder: Number(settings.categoryOrder || 0),
      });
    }

    // Category order is set in Admin > Menu > Travel styles; categories not placed there follow alphabetically
    const rank = categoryRank(await getCategoryOrder());
    return Array.from(byCategory.entries())
      .map(([category, items]) => {
        // Position inside a category is the admin's order; featured is only a badge, not a sort key
        const sorted = items.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
        return {
          category,
          icon: STYLE_CATEGORY_ICONS[category] || 'Star',
          items: sorted,
        };
      })
      .sort((a, b) => rank(a.category) - rank(b.category) || a.category.localeCompare(b.category));
  }

  if (type === 'travel-info') {
    const infos = await prisma.travelInfo.findMany({
      where: { visible: true, status: 'PUBLISHED', showInMenu: true },
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
    });
    const byCategory = new Map();
    for (const info of infos) {
      const category = normalizeCategory(info.category || 'General');
      if (!byCategory.has(category)) byCategory.set(category, []);
      byCategory.get(category).push({
        title: info.title,
        slug: info.slug,
        href: `/travel-info/${info.slug}`,
        description:
          info.content?.shortDescription ||
          (typeof info.meta === 'object' && info.meta?.description) ||
          `Read about ${info.title}`,
        icon: 'Info',
      });
    }
    return Array.from(byCategory.entries()).map(([category, items]) => ({
      category,
      icon: 'Info',
      items,
    }));
  }

  return [];
}
