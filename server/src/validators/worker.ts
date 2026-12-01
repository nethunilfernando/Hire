import { z } from 'zod';

// Money values are integers in minor units (cents).
const money = z.number().int().min(0).max(100_000_000);

export const workerProfileSchema = z.object({
  headline: z.string().trim().min(5).max(120),
  bio: z.string().trim().min(20).max(3000),
  categoryId: z.string().min(1),
  specialityIds: z.array(z.string()).max(20).default([]),
  skills: z.array(z.string().trim().min(1).max(40)).max(30).default([]),
  hourlyRate: money.nullable().optional(),
  fixedRateFrom: money.nullable().optional(),
  experienceYears: z.number().int().min(0).max(80).default(0),
  location: z.string().trim().min(2).max(100),
  availability: z.string().trim().max(200).nullable().optional(),
  isAvailable: z.boolean().default(true),
});

export const searchWorkersSchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().optional(),
  speciality: z.string().optional(),
  location: z.string().trim().max(100).optional(),
  minRate: z.coerce.number().int().min(0).optional(),
  maxRate: z.coerce.number().int().min(0).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  sort: z.enum(['rating', 'price_low', 'price_high', 'newest']).default('rating'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});

export const portfolioItemSchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional(),
});
