import { z } from 'zod';

export const companyBrandingSchema = z.object({
  siteName: z.string().default('Yatra Himalaya'),
  logoUrl: z.string().nullable().optional(),
  primaryColor: z.string().default('#1e293b'),
  secondaryColor: z.string().default('#f8fafc'),
  accentColor: z.string().default('#c2410c'),
  fontHeading: z.string().default('Georgia, serif'),
  fontBody: z.string().default('system-ui, sans-serif'),
  contactEmail: z.string().email().nullable().optional(),
  contactPhone: z.string().nullable().optional(),
  social: z
    .object({
      facebook: z.string().optional(),
      instagram: z.string().optional(),
      youtube: z.string().optional(),
      twitter: z.string().optional(),
    })
    .optional()
    .default({}),
});

export const companyFeaturesSchema = z
  .object({
    blog: z.boolean().default(true),
    tours: z.boolean().default(true),
    travelStyles: z.boolean().default(true),
    multiLanguage: z.boolean().default(true),
  })
  .passthrough();

/** @deprecated */
export const tenantBrandingSchema = companyBrandingSchema;
/** @deprecated */
export const tenantFeaturesSchema = companyFeaturesSchema;
