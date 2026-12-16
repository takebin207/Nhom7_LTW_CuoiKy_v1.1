import { Router } from 'express';
import authRoutes from './auth.routes.js';
import userRoutes from './users.routes.js';
import buildingRoutes from './buildings.routes.js';
import roomRoutes from './rooms.routes.js';
import contactRoutes from './contacts.routes.js';
import statsRoutes from './stats.routes.js';
import contractRoutes from './contracts.routes.js';
import readingRoutes from './readings.routes.js';
import repairRoutes from './repairRequests.routes.js';
import invoiceRoutes from './invoices.routes.js';
import adminRoutes from './admin.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/buildings', buildingRoutes);
router.use('/rooms', roomRoutes);
router.use('/contacts', contactRoutes);
router.use('/contracts', contractRoutes);
router.use('/stats', statsRoutes);
router.use('/readings', readingRoutes);
router.use('/repair-requests', repairRoutes);
router.use('/invoices', invoiceRoutes);
router.use('/admin', adminRoutes);

export default router;