import { Router } from 'express';
import { register, login, getMe, updateMe, changePassword } from '../controllers/auth.controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { authLimiter } from '../middlewares/rateLimit.js';

const router = Router();

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.get('/me', requireAuth, getMe);
router.patch('/me', requireAuth, updateMe);
// doi mat khau cung phai nhap mat khau cu nen cung gioi han so lan thu
router.patch('/me/password', requireAuth, authLimiter, changePassword);

export default router;
