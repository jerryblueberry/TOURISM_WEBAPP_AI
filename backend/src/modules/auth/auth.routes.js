import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { createRateLimiter } from '../../middleware/rateLimit.js';
import * as ctrl from './auth.controller.js';
import twofaRoutes from './twofa.routes.js';
import { acceptRouter as acceptInviteRouter } from '../admin/invites.routes.js';

const router = Router();
const resetLimit = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many password requests. Please try again later.',
});

router.post('/login', ctrl.login);
router.post('/signup', ctrl.signup);
router.post('/logout', ctrl.logout);
router.post('/forgot-password', resetLimit, ctrl.forgotPassword);
router.post('/forgot-password/verify', resetLimit, ctrl.verifyForgotPassword);
router.post('/forgot-password/reset', resetLimit, ctrl.resetForgotPassword);
router.post('/change-password/request', requireAuth, resetLimit, ctrl.requestChangePassword);
router.post('/change-password', requireAuth, resetLimit, ctrl.changePassword);
router.get('/csrf', ctrl.csrf);
router.get('/me', requireAuth, ctrl.me);
router.use('/2fa', twofaRoutes);
router.use('/accept-invite', acceptInviteRouter);

export default router;
