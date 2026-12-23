import { z } from 'zod';

export const inquiryCreateSchema = z.object({
  name: z.string().min(1).max(120),
  email: z.string().email(),
  phone: z.string().optional(),
  message: z.string().max(5000).optional(),
  trekId: z.string().optional(),
  travelerCountry: z.string().optional(),
  landingPath: z.string().optional(),
  referrer: z.string().optional(),
  utmSource: z.string().optional(),
  utmMedium: z.string().optional(),
  utmCampaign: z.string().optional(),
  consent: z.literal(true),
  website: z.string().optional(),
});

export const inquiryUpdateSchema = z.object({
  status: z
    .enum(['NEW', 'CONTACTED', 'QUOTED', 'DEPOSIT_PAID', 'CONFIRMED', 'CLOSED', 'SPAM'])
    .optional(),
  notes: z.string().max(10000).optional(),
  /** Adds one staff note to the end of the notes list. */
  note: z.string().trim().min(1).max(5000).optional(),
});

/** Public contact-form submission (POST /api/contact). Keep in sync with the frontend form. */
export const contactMessageCreateSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().toLowerCase().email('Invalid email').max(200),
  subject: z.string().trim().min(1, 'Subject is required').max(200),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(5000),
  locale: z.string().max(10).optional(),
  landingPath: z.string().max(300).optional(),
  /** Honeypot: real users never fill this */
  website: z.string().max(200).optional(),
  /** Epoch ms when the form was rendered — detects instant bot submits */
  startedAt: z.number().int().optional(),
});

export const CONTACT_MESSAGE_STATUSES = ['NEW', 'READ', 'REPLIED', 'ARCHIVED', 'SPAM'];

export const contactMessageUpdateSchema = z.object({
  status: z.enum(CONTACT_MESSAGE_STATUSES).optional(),
  /** Appends an internal note (never shown to the sender) */
  note: z.string().trim().min(1).max(5000).optional(),
});
