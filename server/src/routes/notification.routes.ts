import { Router } from 'express';
import * as c from '../controllers/notification.controller.js';
import { requireAuth } from '../middleware/auth.js';

export const notificationRoutes = Router();

notificationRoutes.use(requireAuth);
notificationRoutes.get('/', c.listNotifications);
notificationRoutes.post('/read-all', c.markAllRead);
notificationRoutes.post('/:id/read', c.markRead);
