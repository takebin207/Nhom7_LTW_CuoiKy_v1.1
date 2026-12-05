import { Router } from 'express';
import { optionalAuth } from '../middlewares/optionalAuth.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { getRooms, getRoomById, createRoom, updateRoom, deleteRoom } from '../controllers/room.controller.js';

const router = Router();
router.get('/', optionalAuth, getRooms);
router.get('/:id', getRoomById);
router.post('/', requireAuth, requireRole('owner', 'landlord'), createRoom);
router.put('/:id', requireAuth, requireRole('owner', 'landlord'), updateRoom);
router.delete('/:id', requireAuth, requireRole('owner', 'landlord'), deleteRoom);

export default router;
