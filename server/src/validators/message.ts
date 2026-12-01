import { z } from 'zod';

export const startConversationSchema = z.object({
  workerId: z.string().min(1),
  message: z.string().trim().min(1).max(5000).optional(),
});

export const sendMessageSchema = z.object({
  body: z.string().trim().min(1).max(5000),
});
