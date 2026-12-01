import { BookingStatus } from '@prisma/client';
import { z } from 'zod';

export const createBookingSchema = z.object({
  workerId: z.string().min(1),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(3000),
  agreedPrice: z.number().int().min(100, 'Price must be at least 1.00').max(100_000_000),
  scheduledDate: z.coerce.date().nullable().optional(),
});

export const listBookingsSchema = z.object({
  as: z.enum(['client', 'worker', 'all']).default('all'),
  status: z.nativeEnum(BookingStatus).optional(),
});

export const disputeSchema = z.object({
  reason: z.string().trim().min(10).max(2000),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3).max(2000),
});
