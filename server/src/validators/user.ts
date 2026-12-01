import { z } from 'zod';

export const updateMeSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  location: z.string().trim().max(100).nullable().optional(),
});
