import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import * as ctrl from './auth.controller.js';
import twofaRoutes from './twofa.routes.js';
import { acceptRouter as acceptInviteRouter } from '../admin/invites.routes.js';

const router = Router();

router.post('/login', ctrl.login);
router.post('/signup', ctrl.signup);
router.post('/logout', ctrl.logout);
router.get('/csrf', ctrl.csrf);
router.get('/me', requireAuth, ctrl.me);
router.use('/2fa', twofaRoutes);
router.use('/accept-invite', acceptInviteRouter);

export default router;
