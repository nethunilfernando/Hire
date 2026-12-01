import type { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { prisma } from '../config/db.js';
import { env } from '../config/env.js';
import { userId } from '../middleware/auth.js';
import {
  bookingInclude,
  changeStatus,
  loadBookingForUser,
  releaseBooking,
} from '../services/booking.service.js';
import { notify } from '../services/notification.service.js';
import { isMockPayments } from '../services/payment/index.js';
import { refreshWorkerRating } from '../services/rating.service.js';
import { badRequest, conflict, forbidden, notFound } from '../utils/errors.js';
import { param } from '../utils/params.js';
import { createBookingSchema, disputeSchema, listBookingsSchema, reviewSchema } from '../validators/booking.js';

type Booking = Awaited<ReturnType<typeof loadBookingForUser>>;

async function load(req: Request) {
  return loadBookingForUser(param(req, 'id'), userId(req));
}

function mustBeClient(booking: Booking, me: string) {
  if (booking.clientId !== me) throw forbidden('Only the client can do this');
}

function mustBeWorker(booking: Booking, me: string) {
  if (booking.workerId !== me) throw forbidden('Only the worker can do this');
}

const link = (id: string) => `/bookings/${id}`;

export async function createBooking(req: Request, res: Response) {
  const me = userId(req);
  const data = createBookingSchema.parse(req.body);
  if (data.workerId === me) throw badRequest("You can't book yourself");
  const worker = await prisma.user.findUnique({ where: { id: data.workerId }, include: { workerProfile: true } });
  if (!worker?.workerProfile || worker.isBanned) throw notFound('Worker not found');
  if (!worker.workerProfile.isAvailable) throw badRequest('This worker is not taking new jobs right now');

  const booking = await prisma.booking.create({
    data: { ...data, clientId: me, currency: env.currency, scheduledDate: data.scheduledDate ?? null },
    include: bookingInclude,
  });
  await notify(data.workerId, `New booking request: "${booking.title}"`, link(booking.id));
  res.status(201).json(booking);
}

export async function listBookings(req: Request, res: Response) {
  const me = userId(req);
  const { as, status } = listBookingsSchema.parse(req.query);
  const where: Prisma.BookingWhereInput =
    as === 'client' ? { clientId: me } : as === 'worker' ? { workerId: me } : { OR: [{ clientId: me }, { workerId: me }] };
  if (status) where.status = status;
  const bookings = await prisma.booking.findMany({ where, include: bookingInclude, orderBy: { updatedAt: 'desc' } });
  res.json(bookings);
}

export async function getBooking(req: Request, res: Response) {
  res.json(await load(req));
}

export async function acceptBooking(req: Request, res: Response) {
  const me = userId(req);
  const booking = await load(req);
  mustBeWorker(booking, me);
  if (!isMockPayments) {
    const profile = await prisma.workerProfile.findUnique({ where: { userId: me } });
    if (!profile?.payoutsEnabled) throw badRequest('Connect your payout account before accepting paid jobs');
  }
  await changeStatus(booking.id, ['REQUESTED'], 'ACCEPTED');
  await notify(booking.clientId, `"${booking.title}" was accepted. Please complete payment.`, `/checkout/${booking.id}`);
  res.json(await load(req));
}

export async function declineBooking(req: Request, res: Response) {
  const me = userId(req);
  const booking = await load(req);
  mustBeWorker(booking, me);
  await changeStatus(booking.id, ['REQUESTED'], 'DECLINED');
  await notify(booking.clientId, `"${booking.title}" was declined.`, link(booking.id));
  res.json(await load(req));
}

export async function cancelBooking(req: Request, res: Response) {
  const me = userId(req);
  const booking = await load(req);
  mustBeClient(booking, me);
  await changeStatus(booking.id, ['REQUESTED', 'ACCEPTED'], 'CANCELLED');
  await prisma.payment.updateMany({ where: { bookingId: booking.id, status: 'PENDING' }, data: { status: 'FAILED' } });
  await notify(booking.workerId, `"${booking.title}" was cancelled by the client.`, link(booking.id));
  res.json(await load(req));
}

export async function startBooking(req: Request, res: Response) {
  const me = userId(req);
  const booking = await load(req);
  mustBeWorker(booking, me);
  await changeStatus(booking.id, ['PAID'], 'IN_PROGRESS');
  await notify(booking.clientId, `Work has started on "${booking.title}".`, link(booking.id));
  res.json(await load(req));
}

export async function completeBooking(req: Request, res: Response) {
  const me = userId(req);
  const booking = await load(req);
  mustBeWorker(booking, me);
  await changeStatus(booking.id, ['PAID', 'IN_PROGRESS'], 'COMPLETED', { completedAt: new Date() });
  await notify(
    booking.clientId,
    `"${booking.title}" was marked complete. Please confirm within ${env.autoReleaseDays} days or open a dispute.`,
    link(booking.id),
  );
  res.json(await load(req));
}

export async function confirmBooking(req: Request, res: Response) {
  const me = userId(req);
  const booking = await load(req);
  mustBeClient(booking, me);
  await releaseBooking(booking.id, ['COMPLETED']);
  res.json(await load(req));
}

export async function openDispute(req: Request, res: Response) {
  const me = userId(req);
  const booking = await load(req);
  const { reason } = disputeSchema.parse(req.body);
  await prisma.$transaction(async (tx) => {
    await changeStatus(booking.id, ['PAID', 'IN_PROGRESS', 'COMPLETED'], 'DISPUTED', {}, tx);
    await tx.dispute.create({ data: { bookingId: booking.id, openedById: me, reason } });
    const other = me === booking.clientId ? booking.workerId : booking.clientId;
    await notify(other, `A dispute was opened on "${booking.title}". An admin will review it.`, link(booking.id), tx);
  });
  res.json(await load(req));
}

export async function reviewBooking(req: Request, res: Response) {
  const me = userId(req);
  const booking = await load(req);
  if (booking.status !== 'RELEASED') throw badRequest('You can review once the job is complete and paid');
  const { rating, comment } = reviewSchema.parse(req.body);
  if (booking.reviews.some((r) => r.authorId === me)) throw conflict('You have already reviewed this booking');

  const targetId = me === booking.clientId ? booking.workerId : booking.clientId;
  const review = await prisma.review.create({ data: { bookingId: booking.id, authorId: me, targetId, rating, comment } });
  if (targetId === booking.workerId) await refreshWorkerRating(targetId);
  await notify(targetId, `You received a ${rating}★ review for "${booking.title}".`, link(booking.id));
  res.status(201).json(review);
}
