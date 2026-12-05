import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { getBuildings, createBuilding, updateBuilding, deleteBuilding } from '../controllers/building.controller.js';

const router = Router();
router.use(requireAuth, requireRole('owner', 'landlord'));
router.get('/', getBuildings);
router.post('/', createBuilding);
router.put('/:id', updateBuilding);
router.delete('/:id', deleteBuilding);

export default router;
