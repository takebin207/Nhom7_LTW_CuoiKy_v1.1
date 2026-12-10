import { Router } from 'express';
import { bulkSaveReadings, getReadings } from '../controllers/reading.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

const router = Router();

router.use(requireAuth, requireRole('owner', 'landlord'));

router.get('/', getReadings);
router.post('/bulk', bulkSaveReadings);

export default router;
