import { Router } from 'express';
import authRoutes from './auth.routes.js';
import userRoutes from './users.routes.js';
import buildingRoutes from './buildings.routes.js';
import roomRoutes from './rooms.routes.js';
import contactRoutes from './contacts.routes.js';
import statsRoutes from './stats.routes.js';
import contractRoutes from './contracts.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/buildings', buildingRoutes);
router.use('/rooms', roomRoutes);
router.use('/contacts', contactRoutes);
router.use('/contracts', contractRoutes);

// Cac thanh vien them router cua minh o day:
// router.use('/buildings', buildingRoutes);     // TV2
// router.use('/rooms', roomRoutes);             // TV2
// router.use('/contacts', contactRoutes);       // TV2
// router.use('/contracts', contractRoutes);     // TV3
// router.use('/readings', readingRoutes);       // TV4
// router.use('/repair-requests', repairRoutes); // TV4
// router.use('/invoices', invoiceRoutes);       // TV5
router.use('/stats', statsRoutes);               // TV6
// router.use('/buildings', buildingRoutes);      // TV2
// router.use('/rooms', roomRoutes);              // TV2
// router.use('/contacts', contactRoutes);        // TV2
// router.use('/readings', readingRoutes);        // TV4
// router.use('/repair-requests', repairRoutes);  // TV4
// router.use('/invoices', invoiceRoutes);        // TV5
// router.use('/stats', statRoutes);              // TV6

export default router;