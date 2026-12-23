import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1).max(120),
});

export const inviteCreateSchema = z.object({
  email: z.string().email(),
  role: z.enum(['OWNER', 'EDITOR', 'SALES']).optional(),
  ttlHours: z.number().int().min(1).max(168).optional(),
});

export const acceptInviteSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8),
  name: z.string().min(1).max(120).optional(),
  email: z.string().email().optional(),
});

export const twoFactorVerifySchema = z.object({
  code: z.string().min(6).max(8),
});
