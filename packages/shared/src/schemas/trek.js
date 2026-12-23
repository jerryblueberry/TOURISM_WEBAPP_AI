import { z } from 'zod';

export const TREK_DIFFICULTIES = ['EASY', 'MODERATE', 'CHALLENGING', 'STRENUOUS', 'EXTREME'];

export const TREK_PROSE_FIELDS = [
  'title',
  'subtitle',
  'summary',
  'overview',
  'seoTitle',
  'seoDescription',
];

export const SUPPORTED_LOCALES = ['en', 'fr', 'de', 'es', 'ne', 'zh'];

const trekSlugSchema = z
  .string()
  .min(1)
  .max(200)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const trekDifficultySchema = z.enum(TREK_DIFFICULTIES);

export const trekCoreSchema = z.object({
  title: z.string().min(1).max(200),
  slug: trekSlugSchema,
  subtitle: z.string().max(300).nullable().optional(),
  summary: z.string().max(2000).nullable().optional(),
  overview: z.string().max(20000).nullable().optional(),
  countryId: z.string().nullable().optional(),
  regionId: z.string().nullable().optional(),
  featuredImage: z.string().nullable().optional(),
  featuredImageId: z.string().nullable().optional(),
  difficulty: trekDifficultySchema.nullable().optional(),
  durationDays: z.coerce.number().int().min(1).max(120).nullable().optional(),
  maxAltitudeM: z.coerce.number().int().min(0).max(9000).nullable().optional(),
  altitudeGainM: z.coerce.number().int().min(0).max(15000).nullable().optional(),
  priceFrom: z.coerce.number().min(0).nullable().optional(),
  pricePrivate: z.coerce.number().min(0).nullable().optional(),
  currency: z.string().min(3).max(3).optional().default('USD'),
  bestMonths: z.array(z.coerce.number().int().min(1).max(12)).optional().default([]),
  groupSizeMin: z.coerce.number().int().min(1).nullable().optional(),
  groupSizeMax: z.coerce.number().int().min(1).nullable().optional(),
  status: z.enum(['DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED']).optional(),
  visible: z.boolean().optional(),
  featured: z.boolean().optional(),
  travelStyles: z.array(z.string()).optional(),
  meta: z
    .object({
      seoTitle: z.string().optional(),
      seoDescription: z.string().optional(),
      keywords: z.array(z.string()).optional(),
      canonicalUrl: z.string().optional(),
    })
    .optional(),
  industry: z.record(z.any()).optional(),
});

export const trekTranslationUpsertSchema = z.object({
  locale: z.string().min(2).max(8),
  fields: z.record(z.string().nullable()),
});

/** Map free-form legacy difficulty strings → enum */
export function normalizeDifficulty(value) {
  if (!value) return null;
  const v = String(value).trim().toLowerCase();
  if (['easy', 'beginner'].includes(v)) return 'EASY';
  if (['moderate', 'medium', 'intermediate'].includes(v)) return 'MODERATE';
  if (['challenging', 'hard', 'difficult'].includes(v)) return 'CHALLENGING';
  if (['strenuous', 'tough', 'demanding'].includes(v)) return 'STRENUOUS';
  if (['extreme', 'expert', 'very hard'].includes(v)) return 'EXTREME';
  const upper = String(value).toUpperCase();
  return TREK_DIFFICULTIES.includes(upper) ? upper : null;
}

export function difficultyLabel(value) {
  const map = {
    EASY: 'Easy',
    MODERATE: 'Moderate',
    CHALLENGING: 'Challenging',
    STRENUOUS: 'Strenuous',
    EXTREME: 'Extreme',
  };
  return map[value] || value || '—';
}
