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

const newPassword = z.string().min(12).max(128);

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const forgotPasswordVerifySchema = z.object({
  email: z.string().email(),
  code: z.string().regex(/^\d{6}$/),
});

export const forgotPasswordResetSchema = z.object({
  email: z.string().email(),
  resetToken: z.string().min(20),
  password: newPassword,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  code: z.string().regex(/^\d{6}$/),
  password: newPassword,
});
