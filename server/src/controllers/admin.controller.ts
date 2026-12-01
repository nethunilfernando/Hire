import type { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { insensitive, prisma } from '../config/db.js';
import { userId } from '../middleware/auth.js';
import { bookingInclude, refundBooking, releaseBooking } from '../services/booking.service.js';
import { notify } from '../services/notification.service.js';
import { badRequest, conflict, notFound } from '../utils/errors.js';
import { param } from '../utils/params.js';
import {
  adminListSchema,
  adminUpdateUserSchema,
  adminVerifyWorkerSchema,
  resolveDisputeSchema,
} from '../validators/admin.js';

export async function stats(_req: Request, res: Response) {
  const [users, workers, bookings, openDisputes, revenue, volume] = await Promise.all([
    prisma.user.count(),
    prisma.workerProfile.count(),
    prisma.booking.count(),
    prisma.dispute.count({ where: { status: 'OPEN' } }),
    prisma.payment.aggregate({ where: { status: 'RELEASED' }, _sum: { platformFee: true } }),
    prisma.payment.aggregate({ where: { status: { in: ['HELD', 'RELEASED'] } }, _sum: { amount: true } }),
  ]);
  res.json({
    users,
    workers,
    bookings,
    openDisputes,
    revenue: revenue._sum.platformFee ?? 0,
    volume: volume._sum.amount ?? 0,
  });
}

export async function listUsers(req: Request, res: Response) {
  const { q } = adminListSchema.parse(req.query);
  const where: Prisma.UserWhereInput = q
    ? { OR: [{ name: { contains: q, ...insensitive } }, { email: { contains: q, ...insensitive } }] }
    : {};
  const users = await prisma.user.findMany({
    where,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isBanned: true,
      createdAt: true,
      workerProfile: { select: { id: true, isVerified: true, headline: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
  res.json(users);
}

export async function updateUser(req: Request, res: Response) {
  const id = param(req, 'id');
  const data = adminUpdateUserSchema.parse(req.body);
  if (id === userId(req)) throw badRequest("You can't change your own account here");
  const user = await prisma.user.update({
    where: { id },
    // Banning also signs the user out everywhere.
    data: { ...data, ...(data.isBanned ? { tokenVersion: { increment: 1 } } : {}) },
    select: { id: true, role: true, isBanned: true },
  });
  res.json(user);
}

export async function verifyWorker(req: Request, res: Response) {
  const { isVerified } = adminVerifyWorkerSchema.parse(req.body);
  const profile = await prisma.workerProfile.update({ where: { id: param(req, 'id') }, data: { isVerified } });
  if (isVerified) await notify(profile.userId, 'Your profile is now verified ✔', `/workers/${profile.id}`);
  res.json({ id: profile.id, isVerified: profile.isVerified });
}

export async function listBookings(req: Request, res: Response) {
  const { status } = adminListSchema.parse(req.query);
  const bookings = await prisma.booking.findMany({
    where: status ? { status } : {},
    include: bookingInclude,
    orderBy: { updatedAt: 'desc' },
    take: 100,
  });
  res.json(bookings);
}

export async function listDisputes(_req: Request, res: Response) {
  const disputes = await prisma.dispute.findMany({
    include: { booking: { include: bookingInclude }, openedBy: { select: { id: true, name: true } } },
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    take: 100,
  });
  res.json(disputes);
}

export async function resolveDispute(req: Request, res: Response) {
  const { outcome, resolution } = resolveDisputeSchema.parse(req.body);
  const dispute = await prisma.dispute.findUnique({ where: { id: param(req, 'id') } });
  if (!dispute) throw notFound('Dispute not found');
  if (dispute.status !== 'OPEN') throw conflict('This dispute is already resolved');

  if (outcome === 'refund') await refundBooking(dispute.bookingId);
  else await releaseBooking(dispute.bookingId, ['DISPUTED']);

  const updated = await prisma.dispute.update({
    where: { id: dispute.id },
    data: {
      status: outcome === 'refund' ? 'RESOLVED_REFUND' : 'RESOLVED_RELEASE',
      resolution,
      resolvedAt: new Date(),
    },
  });
  res.json(updated);
}
