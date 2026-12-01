import { Router } from 'express';
import * as c from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';

export const authRoutes = Router();

authRoutes.post('/register', authLimiter, c.register);
authRoutes.post('/login', authLimiter, c.login);
authRoutes.post('/refresh', c.refresh);
authRoutes.post('/logout', c.logout);
authRoutes.get('/me', requireAuth, c.me);
authRoutes.post('/forgot-password', authLimiter, c.forgotPassword);
authRoutes.post('/reset-password', authLimiter, c.resetPassword);
authRoutes.post('/change-password', requireAuth, c.changePassword);
