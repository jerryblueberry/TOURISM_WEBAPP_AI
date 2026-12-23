import { prisma } from '../../lib/prisma.js';
import { TREK_PROSE_FIELDS } from '@tourism/shared';

export async function getTranslations(entityType, entityId, locale) {
  const where = {
    entityType,
    entityId,
    ...(locale ? { locale } : {}),
  };
  const rows = await prisma.contentTranslation.findMany({ where });
  const byLocale = {};
  for (const row of rows) {
    if (!byLocale[row.locale]) byLocale[row.locale] = {};
    byLocale[row.locale][row.field] = row.value;
  }
  return byLocale;
}

export async function upsertTranslations(entityType, entityId, locale, fields) {
  const entries = Object.entries(fields || {}).filter(
    ([, v]) => v !== undefined && v !== null
  );
  await prisma.$transaction(
    entries.map(([field, value]) =>
      prisma.contentTranslation.upsert({
        where: {
          entityType_entityId_locale_field: {
            entityType,
            entityId,
            locale,
            field,
          },
        },
        update: { value: String(value) },
        create: {
          entityType,
          entityId,
          locale,
          field,
          value: String(value),
        },
      })
    )
  );
  return getTranslations(entityType, entityId, locale);
}

/**
 * Dual-read: promoted columns first, then content/pricing JSON, then locale overlays.
 */
export function hydrateTrek(trek, localeFields = {}, defaultLocale = 'en') {
  if (!trek) return trek;
  const content = trek.content && typeof trek.content === 'object' ? trek.content : {};
  const pricing = trek.pricing && typeof trek.pricing === 'object' ? trek.pricing : {};
  const industry = trek.industry && typeof trek.industry === 'object' ? trek.industry : {};

  const difficulty =
    trek.difficulty ||
    null;

  const durationDays =
    trek.durationDays ??
    (content.duration ? Number(content.duration) || null : null) ??
    (pricing.duration ? Number(pricing.duration) || null : null);

  const maxAltitudeM =
    trek.maxAltitudeM ??
    (content.maxAltitude ? Number(String(content.maxAltitude).replace(/[^\d]/g, '')) || null : null) ??
    (industry.maxAltitude ? Number(industry.maxAltitude) || null : null);

  const priceFrom =
    trek.priceFrom ??
    (pricing.priceFrom != null ? Number(pricing.priceFrom) : null);

  const hydrated = {
    ...trek,
    subtitle: localeFields.subtitle ?? trek.subtitle ?? content.subtitle ?? null,
    summary:
      localeFields.summary ??
      trek.summary ??
      content.shortDescription ??
      content.summary ??
      null,
    overview:
      localeFields.overview ??
      trek.overview ??
      content.overview ??
      content.description ??
      null,
    title: localeFields.title ?? trek.title,
    difficulty,
    durationDays,
    maxAltitudeM,
    altitudeGainM: trek.altitudeGainM ?? (industry.dailyAltitudeGain ? Number(industry.dailyAltitudeGain) : null),
    priceFrom,
    pricePrivate: trek.pricePrivate ?? (pricing.privatePrice != null ? Number(pricing.privatePrice) : null),
    currency: trek.currency || pricing.currency || 'USD',
    bestMonths: trek.bestMonths?.length
      ? trek.bestMonths
      : normalizeMonths(content.bestSeason || industry.bestSeason),
    groupSizeMin: trek.groupSizeMin ?? content.groupSize?.min ?? null,
    groupSizeMax: trek.groupSizeMax ?? content.groupSize?.max ?? content.groupSize ?? null,
    // Compat shims for legacy UI
    duration: durationDays,
    maxAltitude: maxAltitudeM,
    shortDescription: localeFields.summary ?? trek.summary ?? content.shortDescription,
    description: localeFields.overview ?? trek.overview ?? content.description,
    localeFields,
    defaultLocale,
  };

  if (localeFields.seoTitle || localeFields.seoDescription) {
    hydrated.meta = {
      ...(trek.meta || {}),
      seoTitle: localeFields.seoTitle ?? trek.meta?.seoTitle,
      seoDescription: localeFields.seoDescription ?? trek.meta?.seoDescription,
    };
  }

  return hydrated;
}

function normalizeMonths(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value
      .map((m) => {
        if (typeof m === 'number') return m;
        const names = {
          jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3,
          apr: 4, april: 4, may: 5, jun: 6, june: 6, jul: 7, july: 7,
          aug: 8, august: 8, sep: 9, september: 9, oct: 10, october: 10,
          nov: 11, november: 11, dec: 12, december: 12,
        };
        const key = String(m).toLowerCase();
        return names[key] || Number(m) || null;
      })
      .filter((n) => n >= 1 && n <= 12);
  }
  if (typeof value === 'object') {
    return Object.entries(value)
      .filter(([, v]) => v)
      .map(([k]) => Number(k))
      .filter((n) => n >= 1 && n <= 12);
  }
  return [];
}

export { TREK_PROSE_FIELDS };