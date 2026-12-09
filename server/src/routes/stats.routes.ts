import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import {
  getOverview,
  getRevenue,
  getDebtors,
  remindDebtor,
} from '../controllers/stats.controller.js';

const router = Router();

router.use(requireAuth, requireRole('owner', 'landlord'));

router.get('/overview', getOverview);
router.get('/revenue', getRevenue);
router.get('/debtors', getDebtors);
router.post('/debtors/remind', remindDebtor);

export default router;