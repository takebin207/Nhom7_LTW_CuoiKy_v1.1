import { Router } from 'express';
import {
  generateInvoices,
  getInvoiceById,
  getInvoices,
  markInvoicePaid,
} from '../controllers/invoice.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.js';

const router = Router();

router.use(requireAuth);

router.post('/generate', requireRole('owner', 'landlord'), generateInvoices);
router.get('/', requireRole('owner', 'landlord', 'tenant'), getInvoices);
router.get('/:id', requireRole('owner', 'landlord', 'tenant'), getInvoiceById);
router.patch('/:id/pay', requireRole('owner', 'landlord'), markInvoicePaid);

export default router;
