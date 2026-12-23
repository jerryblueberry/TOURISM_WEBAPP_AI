import { z } from 'zod';

export const mediaUploadMetaSchema = z.object({
  folder: z.string().optional().default('general'),
  alt: z.string().optional(),
});
