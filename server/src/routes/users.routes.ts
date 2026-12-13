import { Router } from 'express';
import { getUsers, getUserById, createUser, updateUser, deleteUser, approveUser, rejectUser } from '../controllers/user.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

const router = Router();

// toan bo route nguoi dung chi chu tro duoc goi
router.use(requireAuth, requireRole('owner'));

router.get('/', getUsers);
router.post('/', createUser);
router.get('/:id', getUserById);
router.patch('/:id', updateUser);
router.delete('/:id', deleteUser);
router.patch('/:id/approve', approveUser);
router.delete('/:id/reject', rejectUser);

export default router;
