import type { Prisma } from '@prisma/client';
import { prisma } from '../config/db.js';

type Db = Prisma.TransactionClient | typeof prisma;

export function notify(userId: string, message: string, link?: string, db: Db = prisma) {
  return db.notification.create({ data: { userId, message, link } });
}
