import type { Request, Response } from 'express';
import { prisma } from '../config/db.js';
import { userId } from '../middleware/auth.js';
import { param } from '../utils/params.js';

export async function listNotifications(req: Request, res: Response) {
  const me = userId(req);
  const [items, unread] = await Promise.all([
    prisma.notification.findMany({ where: { userId: me }, orderBy: { createdAt: 'desc' }, take: 30 }),
    prisma.notification.count({ where: { userId: me, readAt: null } }),
  ]);
  res.json({ items, unread });
}

export async function markRead(req: Request, res: Response) {
  await prisma.notification.updateMany({
    where: { id: param(req, 'id'), userId: userId(req), readAt: null },
    data: { readAt: new Date() },
  });
  res.json({ ok: true });
}

export async function markAllRead(req: Request, res: Response) {
  await prisma.notification.updateMany({ where: { userId: userId(req), readAt: null }, data: { readAt: new Date() } });
  res.json({ ok: true });
}
