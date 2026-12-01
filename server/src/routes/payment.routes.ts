import { Router } from 'express';
import * as c from '../controllers/payment.controller.js';
import { requireAuth } from '../middleware/auth.js';

export const paymentRoutes = Router();

paymentRoutes.get('/config', c.paymentConfig);
paymentRoutes.post('/checkout', requireAuth, c.createCheckout);
paymentRoutes.post('/mock/:bookingId/confirm', requireAuth, c.confirmMockPayment);
paymentRoutes.post('/sync/:bookingId', requireAuth, c.syncPayment);
paymentRoutes.post('/connect/onboard', requireAuth, c.connectOnboard);
paymentRoutes.get('/connect/status', requireAuth, c.connectStatus);
