import type { BookingStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/db.js';
import { env } from '../config/env.js';
import { badRequest, conflict, notFound } from '../utils/errors.js';
import { publicUserSelect } from '../utils/serialize.js';
import { notify } from './notification.service.js';
import { paymentProvider } from './payment/index.js';

export const bookingInclude = {
  client: { select: publicUserSelect },
  worker: { select: { ...publicUserSelect, workerProfile: { select: { id: true, headline: true } } } },
  payment: {
    select: { id: true, amount: true, platformFee: true, currency: true, provider: true, status: true, createdAt: true },
  },
  dispute: true,
  reviews: { select: { id: true, authorId: true, targetId: true, rating: true, comment: true, createdAt: true } },
} satisfies Prisma.BookingInclude;

/** Load a booking the user takes part in (admins can load any booking). */
export async function loadBookingForUser(bookingId: string, userId: string, isAdmin = false) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: bookingInclude });
  if (!booking || (!isAdmin && booking.clientId !== userId && booking.workerId !== userId)) {
    throw notFound('Booking not found');
  }
  return booking;
}

/**
 * Move a booking to a new status, but only if it is currently in one of `from`.
 * The status check and update happen in one query so two requests can't both win.
 */
export async function changeStatus(
  bookingId: string,
  from: BookingStatus[],
  to: BookingStatus,
  data: Prisma.BookingUpdateManyMutationInput = {},
  db: Prisma.TransactionClient | typeof prisma = prisma,
) {
  const { count } = await db.booking.updateMany({
    where: { id: bookingId, status: { in: from } },
    data: { ...data, status: to },
  });
  if (count === 0) throw conflict(`This booking can't be changed to ${to.toLowerCase().replace('_', ' ')} right now`);
}

/** Called once the payment provider confirms the client has paid. Safe to call twice. */
export async function markPaymentHeld(paymentId: string, providerPaymentId?: string | null) {
  const pending = await prisma.payment.findUnique({ where: { id: paymentId }, include: { booking: true } });
  if (!pending || pending.status !== 'PENDING') return;

  if (pending.booking.status !== 'ACCEPTED') {
    // The booking was cancelled while the client was paying, so give the money back.
    const paid = { ...pending, providerPaymentId: providerPaymentId ?? pending.providerPaymentId };
    await paymentProvider.refund(paid);
    await prisma.payment.update({
      where: { id: paymentId },
      data: { status: 'REFUNDED', providerPaymentId: paid.providerPaymentId },
    });
    return;
  }

  await prisma.$transaction(async (tx) => {
    const { count } = await tx.payment.updateMany({
      where: { id: paymentId, status: 'PENDING' },
      data: { status: 'HELD', providerPaymentId: providerPaymentId ?? undefined },
    });
    if (count === 0) return; // already processed
    const payment = await tx.payment.findUniqueOrThrow({ where: { id: paymentId }, include: { booking: true } });
    await changeStatus(payment.bookingId, ['ACCEPTED'], 'PAID', {}, tx);
    await notify(
      payment.booking.workerId,
      `Payment received for "${payment.booking.title}". You can start the job.`,
      `/bookings/${payment.bookingId}`,
      tx,
    );
  });
}

/** Pay the worker their share of the held payment. */
export async function releaseBooking(bookingId: string, allowedFrom: BookingStatus[]) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { payment: true, worker: { include: { workerProfile: true } } },
  });
  if (!booking) throw notFound('Booking not found');
  if (!allowedFrom.includes(booking.status)) throw conflict('This booking is not ready to be released');
  const payment = booking.payment;
  if (!payment || payment.status !== 'HELD') throw badRequest('There is no held payment for this booking');

  const { transferId } = await paymentProvider.release(payment, booking.worker.workerProfile?.payoutAccountId ?? null);

  await prisma.$transaction(async (tx) => {
    await changeStatus(bookingId, allowedFrom, 'RELEASED', {}, tx);
    await tx.payment.update({ where: { id: payment.id }, data: { status: 'RELEASED', providerTransferId: transferId } });
    await notify(
      booking.workerId,
      `Payment for "${booking.title}" has been released to you.`,
      `/bookings/${bookingId}`,
      tx,
    );
    await notify(booking.clientId, `"${booking.title}" is complete. Please leave a review.`, `/bookings/${bookingId}`, tx);
  });
}

/** Return the held payment to the client (used when a dispute is resolved in the client's favour). */
export async function refundBooking(bookingId: string) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { payment: true } });
  if (!booking) throw notFound('Booking not found');
  if (booking.status !== 'DISPUTED') throw conflict('Only disputed bookings can be refunded');
  const payment = booking.payment;
  if (!payment || payment.status !== 'HELD') throw badRequest('There is no held payment for this booking');

  await paymentProvider.refund(payment);

  await prisma.$transaction(async (tx) => {
    await changeStatus(bookingId, ['DISPUTED'], 'REFUNDED', {}, tx);
    await tx.payment.update({ where: { id: payment.id }, data: { status: 'REFUNDED' } });
    await notify(booking.clientId, `You have been refunded for "${booking.title}".`, `/bookings/${bookingId}`, tx);
    await notify(booking.workerId, `"${booking.title}" was refunded to the client.`, `/bookings/${bookingId}`, tx);
  });
}

/** Release payments for completed jobs the client hasn't confirmed within AUTO_RELEASE_DAYS. */
export async function autoReleaseCompleted() {
  const cutoff = new Date(Date.now() - env.autoReleaseDays * 24 * 60 * 60 * 1000);
  const due = await prisma.booking.findMany({
    where: { status: 'COMPLETED', completedAt: { lte: cutoff } },
    select: { id: true },
  });
  for (const { id } of due) {
    try {
      await releaseBooking(id, ['COMPLETED']);
      console.log(`Auto-released payment for booking ${id}`);
    } catch (err) {
      console.error(`Auto-release failed for booking ${id}`, err);
    }
  }
}
