import { BookingStatus } from '@prisma/client';
import { z } from 'zod';

export const adminUpdateUserSchema = z.object({
  isBanned: z.boolean().optional(),
  role: z.enum(['USER', 'ADMIN']).optional(),
});

export const adminVerifyWorkerSchema = z.object({
  isVerified: z.boolean(),
});

export const resolveDisputeSchema = z.object({
  outcome: z.enum(['refund', 'release']),
  resolution: z.string().trim().min(3).max(2000),
});

export const adminListSchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.nativeEnum(BookingStatus).optional(),
});
