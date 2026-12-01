import Stripe from 'stripe';
import { env } from '../../config/env.js';
import { badRequest } from '../../utils/errors.js';
import type { PaymentProvider } from './types.js';

// Stripe Connect with "separate charges and transfers": the client pays the
// platform, the money is held, and on release it is transferred to the
// worker's connected account minus the platform fee.

let client: Stripe | null = null;

export function stripe() {
  if (!env.stripeSecretKey) throw badRequest('Stripe is not configured');
  client ??= new Stripe(env.stripeSecretKey);
  return client;
}

export const stripeProvider: PaymentProvider = {
  name: 'stripe',

  async createCheckout({ booking, payment, clientEmail }) {
    const session = await stripe().checkout.sessions.create({
      mode: 'payment',
      customer_email: clientEmail,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: payment.currency,
            unit_amount: payment.amount,
            product_data: { name: booking.title },
          },
        },
      ],
      payment_intent_data: { transfer_group: booking.id, metadata: { bookingId: booking.id, paymentId: payment.id } },
      metadata: { bookingId: booking.id, paymentId: payment.id },
      success_url: `${env.clientUrl}/checkout/${booking.id}/success`,
      cancel_url: `${env.clientUrl}/checkout/${booking.id}`,
    });
    return { sessionId: session.id, url: session.url ?? undefined };
  },

  async release(payment, payoutAccountId) {
    if (!payoutAccountId) throw badRequest('The worker has not connected a payout account');
    if (!payment.providerPaymentId) throw badRequest('Payment has no Stripe payment intent');
    const intent = await stripe().paymentIntents.retrieve(payment.providerPaymentId);
    const chargeId = typeof intent.latest_charge === 'string' ? intent.latest_charge : intent.latest_charge?.id;
    const transfer = await stripe().transfers.create(
      {
        amount: payment.amount - payment.platformFee,
        currency: payment.currency,
        destination: payoutAccountId,
        transfer_group: payment.bookingId,
        source_transaction: chargeId,
      },
      { idempotencyKey: `release_${payment.id}` },
    );
    return { transferId: transfer.id };
  },

  async refund(payment) {
    if (!payment.providerPaymentId) throw badRequest('Payment has no Stripe payment intent');
    await stripe().refunds.create({ payment_intent: payment.providerPaymentId }, { idempotencyKey: `refund_${payment.id}` });
  },
};

/** Create (if needed) an Express connected account and return an onboarding link. */
export async function createOnboardingLink(email: string, existingAccountId: string | null) {
  const accountId =
    existingAccountId ??
    (
      await stripe().accounts.create({
        type: 'express',
        email,
        capabilities: { transfers: { requested: true } },
      })
    ).id;
  const link = await stripe().accountLinks.create({
    account: accountId,
    type: 'account_onboarding',
    refresh_url: `${env.clientUrl}/profile/edit?payout=refresh`,
    return_url: `${env.clientUrl}/profile/edit?payout=done`,
  });
  return { accountId, url: link.url };
}

export async function payoutsEnabled(accountId: string) {
  const account = await stripe().accounts.retrieve(accountId);
  return Boolean(account.payouts_enabled);
}
