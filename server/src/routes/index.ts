import { Router } from 'express';
import authRoutes from './auth.routes.js';
import userRoutes from './users.routes.js';
import buildingRoutes from './buildings.routes.js';
import roomRoutes from './rooms.routes.js';
import contactRoutes from './contacts.routes.js';
import contractRoutes from './contracts.routes.js';
import readingRoutes from './readings.routes.js';
import repairRoutes from './repairRequests.routes.js';
import invoiceRoutes from './invoices.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/buildings', buildingRoutes);
router.use('/rooms', roomRoutes);
router.use('/contacts', contactRoutes);
router.use('/contracts', contractRoutes);
router.use('/readings', readingRoutes);
router.use('/repair-requests', repairRoutes);
router.use('/invoices', invoiceRoutes);

// Cac thanh vien them router cua minh o day:
// router.use('/stats', statRoutes);              // TV6

export default router;
