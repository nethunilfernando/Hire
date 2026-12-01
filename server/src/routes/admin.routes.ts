import { Router } from 'express';
import * as c from '../controllers/admin.controller.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

export const adminRoutes = Router();

adminRoutes.use(requireAuth, requireAdmin);
adminRoutes.get('/stats', c.stats);
adminRoutes.get('/users', c.listUsers);
adminRoutes.patch('/users/:id', c.updateUser);
adminRoutes.patch('/workers/:id/verify', c.verifyWorker);
adminRoutes.get('/bookings', c.listBookings);
adminRoutes.get('/disputes', c.listDisputes);
adminRoutes.post('/disputes/:id/resolve', c.resolveDispute);
