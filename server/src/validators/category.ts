import { z } from 'zod';

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  icon: z.string().trim().max(10).nullable().optional(),
  description: z.string().trim().max(300).nullable().optional(),
});

export const specialitySchema = z.object({
  name: z.string().trim().min(2).max(60),
});
