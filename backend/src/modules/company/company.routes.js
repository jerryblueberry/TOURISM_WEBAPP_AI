import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import * as ctrl from './company.controller.js';

const router = Router();

router.get('/', ctrl.getCurrent);
router.patch('/', requireAuth, ctrl.updateSettings);
router.put('/theme', requireAuth, ctrl.updateTheme);
router.put('/seo-checklist', requireAuth, ctrl.updateSeoTask);

export default router;
