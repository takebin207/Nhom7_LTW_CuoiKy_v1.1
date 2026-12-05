import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/auth.js';
import { createContact, getContacts, updateContact } from '../controllers/contact.controller.js';

const router = Router();
router.post('/', createContact);
router.get('/', requireAuth, requireRole('owner', 'landlord'), getContacts);
router.patch('/:id', requireAuth, requireRole('owner', 'landlord'), updateContact);

export default router;
