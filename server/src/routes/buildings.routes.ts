import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { getBuildings, getPublicBuildings, createBuilding, updateBuilding, deleteBuilding } from '../controllers/building.controller.js';

const router = Router();
// dat truoc router.use(requireAuth) vi trang dang ky chua co token
router.get('/public', getPublicBuildings);
router.use(requireAuth, requireRole('owner', 'landlord'));
router.get('/', getBuildings);
router.post('/', createBuilding);
router.put('/:id', updateBuilding);
router.delete('/:id', deleteBuilding);

export default router;
