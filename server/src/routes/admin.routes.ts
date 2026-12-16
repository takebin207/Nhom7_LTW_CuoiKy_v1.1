import { Router } from 'express';
import { approveOwner, getOwners, rejectOwner, setOwnerActive } from '../controllers/admin.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/owners', getOwners);
router.patch('/owners/:id/approve', approveOwner);
router.delete('/owners/:id/reject', rejectOwner);
router.patch('/owners/:id/active', setOwnerActive);

export default router;
