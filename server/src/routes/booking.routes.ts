import { Router } from 'express';
import * as c from '../controllers/booking.controller.js';
import { requireAuth } from '../middleware/auth.js';

export const bookingRoutes = Router();

bookingRoutes.use(requireAuth);
bookingRoutes.post('/', c.createBooking);
bookingRoutes.get('/', c.listBookings);
bookingRoutes.get('/:id', c.getBooking);
bookingRoutes.patch('/:id/accept', c.acceptBooking);
bookingRoutes.patch('/:id/decline', c.declineBooking);
bookingRoutes.patch('/:id/cancel', c.cancelBooking);
bookingRoutes.patch('/:id/start', c.startBooking);
bookingRoutes.patch('/:id/complete', c.completeBooking);
bookingRoutes.patch('/:id/confirm', c.confirmBooking);
bookingRoutes.post('/:id/dispute', c.openDispute);
bookingRoutes.post('/:id/review', c.reviewBooking);
