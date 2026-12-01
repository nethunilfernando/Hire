import { PrismaClient } from '@prisma/client';
import { env } from './env.js';

export const prisma = new PrismaClient();

// SQLite `contains` is already case-insensitive; PostgreSQL needs mode: 'insensitive'.
export const insensitive = env.databaseUrl.startsWith('postgres') ? ({ mode: 'insensitive' } as const) : {};
