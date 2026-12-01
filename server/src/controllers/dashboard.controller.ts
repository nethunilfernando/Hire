import type { Request, Response } from 'express';
import { prisma } from '../config/db.js';
import { userId } from '../middleware/auth.js';
import { bookingInclude } from '../services/booking.service.js';

async function statusCounts(where: { clientId: string } | { workerId: string }) {
  const groups = await prisma.booking.groupBy({ by: ['status'], where, _count: true });
  return Object.fromEntries(groups.map((g) => [g.status, g._count]));
}

export async function dashboard(req: Request, res: Response) {
  const me = userId(req);
  const profile = await prisma.workerProfile.findUnique({
    where: { userId: me },
    select: { id: true, ratingAvg: true, ratingCount: true, isAvailable: true, isVerified: true },
  });

  const [clientCounts, clientRecent, spent] = await Promise.all([
    statusCounts({ clientId: me }),
    prisma.booking.findMany({ where: { clientId: me }, include: bookingInclude, orderBy: { updatedAt: 'desc' }, take: 5 }),
    prisma.payment.aggregate({
      where: { status: { in: ['HELD', 'RELEASED'] }, booking: { clientId: me } },
      _sum: { amount: true },
    }),
  ]);

  let worker = null;
  if (profile) {
    const [counts, recent, earned, pending] = await Promise.all([
      statusCounts({ workerId: me }),
      prisma.booking.findMany({ where: { workerId: me }, include: bookingInclude, orderBy: { updatedAt: 'desc' }, take: 5 }),
      prisma.payment.aggregate({
        where: { status: 'RELEASED', booking: { workerId: me } },
        _sum: { amount: true, platformFee: true },
      }),
      prisma.payment.aggregate({
        where: { status: 'HELD', booking: { workerId: me } },
        _sum: { amount: true, platformFee: true },
      }),
    ]);
    worker = {
      profile,
      counts,
      recent,
      earned: (earned._sum.amount ?? 0) - (earned._sum.platformFee ?? 0),
      pending: (pending._sum.amount ?? 0) - (pending._sum.platformFee ?? 0),
    };
  }

  res.json({
    client: { counts: clientCounts, recent: clientRecent, spent: spent._sum.amount ?? 0 },
    worker,
  });
}
