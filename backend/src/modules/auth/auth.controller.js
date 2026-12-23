import { loginSchema, signupSchema } from '@tourism/shared';
import { env } from '../../config/env.js';
import { asyncHandler } from '../../lib/errors.js';
import { publicCompany } from '../../lib/json.js';
import { prisma } from '../../lib/prisma.js';
import * as authService from './auth.service.js';

function setAuthCookie(res, token) {
  res.cookie(env.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export const login = asyncHandler(async (req, res) => {
  const body = loginSchema.parse(req.body);
  const result = await authService.login(body);
  setAuthCookie(res, result.token);
  res.json({ success: true, ...result });
});

export const signup = asyncHandler(async (req, res) => {
  const body = signupSchema.parse(req.body);
  const result = await authService.signup(body);
  setAuthCookie(res, result.token);
  res.status(201).json({ success: true, ...result });
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie(env.cookieName, { path: '/' });
  res.json({ success: true });
});

export const me = asyncHandler(async (req, res) => {
  const admin = await authService.me(req.admin.id);
  const company = await prisma.companySettings.findUnique({ where: { id: 'company' } });
  res.json({ success: true, admin, company: publicCompany(company) });
});

/** Double-submit CSRF bootstrap for admin uploads / mutations via Next proxy */
export const csrf = asyncHandler(async (req, res) => {
  const token = req.csrfToken || req.cookies?.[env.csrfCookieName];
  res.json({ success: true, csrfToken: token || null, header: env.csrfHeaderName });
});
