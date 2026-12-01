import { Router } from 'express';
import { dashboard } from '../controllers/dashboard.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { adminRoutes } from './admin.routes.js';
import { authRoutes } from './auth.routes.js';
import { bookingRoutes } from './booking.routes.js';
import { categoryRoutes } from './category.routes.js';
import { conversationRoutes } from './conversation.routes.js';
import { notificationRoutes } from './notification.routes.js';
import { paymentRoutes } from './payment.routes.js';
import { userRoutes } from './user.routes.js';
import { workerRoutes } from './worker.routes.js';

export const api = Router();

api.get('/health', (_req, res) => {
  res.json({ ok: true });
});
api.use('/auth', authRoutes);
api.use('/users', userRoutes);
api.use('/workers', workerRoutes);
api.use('/categories', categoryRoutes);
api.use('/conversations', conversationRoutes);
api.use('/bookings', bookingRoutes);
api.use('/payments', paymentRoutes);
api.use('/notifications', notificationRoutes);
api.use('/admin', adminRoutes);
api.get('/dashboard', requireAuth, dashboard);
