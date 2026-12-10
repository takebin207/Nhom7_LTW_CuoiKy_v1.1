import { Router } from 'express';
import {
  createRepairRequest,
  getRepairRequests,
  updateRepairStatus,
} from '../controllers/repairRequest.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { uploadRepairImages } from '../middlewares/upload.js';

const router = Router();

router.use(requireAuth);

router.get('/', requireRole('owner', 'landlord', 'tenant'), getRepairRequests);
router.post('/', requireRole('tenant'), uploadRepairImages, createRepairRequest);
router.patch('/:id/status', requireRole('owner', 'landlord'), updateRepairStatus);

export default router;
