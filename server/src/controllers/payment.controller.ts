import type { Request, Response } from 'express';
import { prisma } from '../config/db.js';
import { env } from '../config/env.js';
import { userId } from '../middleware/auth.js';
import { loadBookingForUser, markPaymentHeld } from '../services/booking.service.js';
import { isMockPayments, paymentProvider } from '../services/payment/index.js';
import { createOnboardingLink, payoutsEnabled, stripe } from '../services/payment/stripe.js';
import { badRequest, forbidden } from '../utils/errors.js';
import { platformFee } from '../utils/money.js';
import { param } from '../utils/params.js';

export function paymentConfig(_req: Request, res: Response) {
  res.json({ provider: paymentProvider.name, currency: env.currency, platformFeePercent: env.platformFeePercent });
}

async function clientBooking(req: Request, bookingId: string) {
  const me = userId(req);
  const booking = await loadBookingForUser(bookingId, me);
  if (booking.clientId !== me) throw forbidden('Only the client can pay for this booking');
  return booking;
}

export async function createCheckout(req: Request, res: Response) {
  const bookingId = String(req.body?.bookingId ?? '');
  const booking = await clientBooking(req, bookingId);
  if (booking.status !== 'ACCEPTED') throw badRequest('This booking is not waiting for payment');

  const existing = await prisma.payment.findUnique({ where: { bookingId } });
  if (existing && existing.status !== 'PENDING' && existing.status !== 'FAILED') {
    throw badRequest('This booking has already been paid');
  }
  const amounts = {
    amount: booking.agreedPrice,
    platformFee: platformFee(booking.agreedPrice),
    currency: booking.currency,
    provider: paymentProvider.name,
    status: 'PENDING' as const,
  };
  const payment = await prisma.payment.upsert({
    where: { bookingId },
    create: { ...amounts, bookingId },
    update: amounts,
  });

  const me = await prisma.user.findUniqueOrThrow({ where: { id: userId(req) } });
  const { sessionId, url } = await paymentProvider.createCheckout({ booking, payment, clientEmail: me.email });
  if (sessionId) await prisma.payment.update({ where: { id: payment.id }, data: { providerSessionId: sessionId } });
  res.json({ provider: paymentProvider.name, url: url ?? null });
}

/** Mock provider only: the in-app "Pay" button. */
export async function confirmMockPayment(req: Request, res: Response) {
  if (!isMockPayments) throw forbidden('Mock payments are disabled');
  const booking = await clientBooking(req, param(req, 'bookingId'));
  const payment = await prisma.payment.findUnique({ where: { bookingId: booking.id } });
  if (!payment || payment.status !== 'PENDING') throw badRequest('Start checkout first');
  await markPaymentHeld(payment.id, `mock_pi_${payment.id}`);
  res.json(await loadBookingForUser(booking.id, userId(req)));
}

/**
 * Stripe only: after returning from Checkout, ask Stripe directly whether the
 * session was paid. This is a fallback for when the webhook hasn't arrived yet.
 */
export async function syncPayment(req: Request, res: Response) {
  const booking = await clientBooking(req, param(req, 'bookingId'));
  const payment = await prisma.payment.findUnique({ where: { bookingId: booking.id } });
  if (!isMockPayments && payment?.status === 'PENDING' && payment.providerSessionId) {
    const session = await stripe().checkout.sessions.retrieve(payment.providerSessionId);
    if (session.payment_status === 'paid') {
      const intent = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;
      await markPaymentHeld(payment.id, intent);
    }
  }
  res.json(await loadBookingForUser(booking.id, userId(req)));
}

export async function connectOnboard(req: Request, res: Response) {
  if (isMockPayments) throw badRequest('Payouts are simulated in development, no setup needed');
  const me = await prisma.user.findUniqueOrThrow({ where: { id: userId(req) }, include: { workerProfile: true } });
  if (!me.workerProfile) throw badRequest('Create your worker profile first');
  const { accountId, url } = await createOnboardingLink(me.email, me.workerProfile.payoutAccountId);
  await prisma.workerProfile.update({ where: { id: me.workerProfile.id }, data: { payoutAccountId: accountId } });
  res.json({ url });
}

export async function connectStatus(req: Request, res: Response) {
  if (isMockPayments) {
    res.json({ required: false, enabled: true });
    return;
  }
  const profile = await prisma.workerProfile.findUnique({ where: { userId: userId(req) } });
  if (!profile?.payoutAccountId) {
    res.json({ required: true, enabled: false });
    return;
  }
  const enabled = await payoutsEnabled(profile.payoutAccountId);
  if (enabled !== profile.payoutsEnabled) {
    await prisma.workerProfile.update({ where: { id: profile.id }, data: { payoutsEnabled: enabled } });
  }
  res.json({ required: true, enabled });
}
