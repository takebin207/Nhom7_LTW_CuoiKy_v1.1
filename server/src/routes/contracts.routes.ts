import { Router } from 'express';
import { createContract, endContract, getContracts, getMyContract } from '../controllers/contract.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/me', requireRole('tenant'), getMyContract);
router.get('/', requireRole('owner'), getContracts);
router.post('/', requireRole('owner'), createContract);
router.patch('/:id/end', requireRole('owner'), endContract);

export default router;
