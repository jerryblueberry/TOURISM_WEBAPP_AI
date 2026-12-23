/**
 * Expand: promote Trek JSON → columns + ContentTranslation rows.
 * Idempotent. Usage: node scripts/backfill-trek-fields.js [--dry-run]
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

const MONTHS = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3,
  apr: 4, april: 4, may: 5, jun: 6, june: 6, jul: 7, july: 7,
  aug: 8, august: 8, sep: 9, september: 9, oct: 10, october: 10,
  nov: 11, november: 11, dec: 12, december: 12,
};

function toInt(v) {
  if (v == null || v === '') return null;
  const n = Number(String(v).replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? Math.round(n) : null;
}

function toFloat(v) {
  if (v == null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function monthsFrom(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return [
      ...new Set(
        value
          .map((m) => {
            if (typeof m === 'number') return m;
            const key = String(m).toLowerCase();
            return MONTHS[key] || toInt(m);
          })
          .filter((n) => n >= 1 && n <= 12)
      ),
    ];
  }
  if (typeof value === 'object') {
    return Object.entries(value)
      .filter(([, v]) => v)
      .map(([k]) => toInt(k) || MONTHS[String(k).toLowerCase()])
      .filter((n) => n >= 1 && n <= 12);
  }
  return [];
}

async function upsertLocale(tenantId, trekId, locale, field, value) {
  if (value == null || value === '') return 0;
  if (dryRun) return 1;
  await prisma.contentTranslation.upsert({
    where: {
      tenantId_entityType_entityId_locale_field: {
        tenantId,
        entityType: 'trek',
        entityId: trekId,
        locale,
        field,
      },
    },
    update: { value: String(value) },
    create: {
      tenantId,
      entityType: 'trek',
      entityId: trekId,
      locale,
      field,
      value: String(value),
    },
  });
  return 1;
}

async function main() {
  const treks = await prisma.trek.findMany();
  let updated = 0;
  let localeRows = 0;

  for (const trek of treks) {
    const content = trek.content && typeof trek.content === 'object' ? trek.content : {};
    const pricing = trek.pricing && typeof trek.pricing === 'object' ? trek.pricing : {};
    const industry = trek.industry && typeof trek.industry === 'object' ? trek.industry : {};
    const meta = trek.meta && typeof trek.meta === 'object' ? trek.meta : {};

    const data = {
      subtitle: trek.subtitle || content.subtitle || null,
      summary: trek.summary || content.shortDescription || content.summary || null,
      overview: trek.overview || content.overview || content.description || null,
      difficulty: trek.difficulty || normalizeDifficulty(content.difficulty || trek.content?.difficulty),
      durationDays:
        trek.durationDays ??
        toInt(content.duration || content.trekDays || pricing.duration),
      maxAltitudeM:
        trek.maxAltitudeM ??
        toInt(content.maxAltitude || industry.maxAltitude),
      altitudeGainM:
        trek.altitudeGainM ??
        toInt(content.altitudeGain || industry.dailyAltitudeGain),
      priceFrom: trek.priceFrom ?? toFloat(pricing.priceFrom),
      pricePrivate: trek.pricePrivate ?? toFloat(pricing.privatePrice || pricing.priceUpTo),
      currency: trek.currency || pricing.currency || 'USD',
      bestMonths: trek.bestMonths?.length
        ? trek.bestMonths
        : monthsFrom(content.bestSeason || content.availableMonths || industry.bestSeason),
      groupSizeMin: trek.groupSizeMin ?? toInt(content.groupSize?.min),
      groupSizeMax:
        trek.groupSizeMax ??
        toInt(content.groupSize?.max ?? (typeof content.groupSize === 'number' ? content.groupSize : null)),
    };

    if (!dryRun) {
      await prisma.trek.update({ where: { id: trek.id }, data });
    }
    updated += 1;

    // Default locale prose from promoted / content
    localeRows += await upsertLocale(trek.tenantId, trek.id, 'en', 'title', trek.title);
    localeRows += await upsertLocale(trek.tenantId, trek.id, 'en', 'subtitle', data.subtitle);
    localeRows += await upsertLocale(trek.tenantId, trek.id, 'en', 'summary', data.summary);
    localeRows += await upsertLocale(trek.tenantId, trek.id, 'en', 'overview', data.overview);
    localeRows += await upsertLocale(trek.tenantId, trek.id, 'en', 'seoTitle', meta.seoTitle);
    localeRows += await upsertLocale(trek.tenantId, trek.id, 'en', 'seoDescription', meta.seoDescription);

    // Legacy translations JSON → ContentTranslation
    const translations =
      trek.translations && typeof trek.translations === 'object' ? trek.translations : {};
    for (const [locale, blob] of Object.entries(translations)) {
      if (!blob || typeof blob !== 'object') continue;
      localeRows += await upsertLocale(trek.tenantId, trek.id, locale, 'title', blob.title);
      localeRows += await upsertLocale(trek.tenantId, trek.id, locale, 'subtitle', blob.subtitle);
      localeRows += await upsertLocale(
        trek.tenantId,
        trek.id,
        locale,
        'summary',
        blob.shortDescription || blob.summary
      );
      localeRows += await upsertLocale(
        trek.tenantId,
        trek.id,
        locale,
        'overview',
        blob.overview || blob.description
      );
      localeRows += await upsertLocale(
        trek.tenantId,
        trek.id,
        locale,
        'seoTitle',
        blob.meta?.seoTitle || blob.seoTitle
      );
      localeRows += await upsertLocale(
        trek.tenantId,
        trek.id,
        locale,
        'seoDescription',
        blob.meta?.seoDescription || blob.seoDescription
      );
    }
  }

  console.log({ treks: treks.length, updated, localeRows, dryRun });
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
