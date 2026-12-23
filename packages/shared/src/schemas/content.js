import { z } from 'zod';

export const slugSchema = z
  .string()
  .min(1)
  .max(200)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const countryCreateSchema = z.object({
  name: z.string().min(1),
  slug: slugSchema,
  code: z.string().optional(),
  image: z.string().nullable().optional(),
  gallery: z.array(z.string()).optional().default([]),
  content: z.record(z.any()).optional().default({}),
  meta: z.record(z.any()).optional().default({}),
  status: z.enum(['DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED']).optional().default('PUBLISHED'),
  visible: z.boolean().optional().default(true),
  featured: z.boolean().optional().default(false),
  translations: z.record(z.any()).optional().default({}),
});

export const regionCreateSchema = z.object({
  name: z.string().min(1),
  slug: slugSchema,
  countryId: z.string().cuid(),
  image: z.string().nullable().optional(),
  gallery: z.array(z.string()).optional().default([]),
  content: z.record(z.any()).optional().default({}),
  meta: z.record(z.any()).optional().default({}),
  status: z.enum(['DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED']).optional().default('PUBLISHED'),
  visible: z.boolean().optional().default(true),
  featured: z.boolean().optional().default(false),
  translations: z.record(z.any()).optional().default({}),
});

export const trekCreateSchema = z.object({
  title: z.string().min(1),
  slug: slugSchema,
  countryId: z.string().nullable().optional(),
  regionId: z.string().nullable().optional(),
  featuredImage: z.string().nullable().optional(),
  gallery: z.array(z.any()).optional().default([]),
  content: z.record(z.any()).optional().default({}),
  pricing: z.record(z.any()).optional().default({}),
  itinerary: z.any().optional().default([]),
  travelStyles: z.array(z.string()).optional().default([]),
  categoryIds: z.array(z.string()).optional().default([]),
  meta: z.record(z.any()).optional().default({}),
  status: z.enum(['DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED']).optional().default('PUBLISHED'),
  visible: z.boolean().optional().default(true),
  featured: z.boolean().optional().default(false),
  translations: z.record(z.any()).optional().default({}),
});

