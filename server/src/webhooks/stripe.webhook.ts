import type { Request, Response } from 'express';
import type Stripe from 'stripe';
import { prisma } from '../config/db.js';
import { env } from '../config/env.js';
import { markPaymentHeld } from '../services/booking.service.js';
import { stripe } from '../services/payment/stripe.js';

// Mounted with express.raw() so the signature can be checked against the exact body.
export async function stripeWebhook(req: Request, res: Response) {
  if (!env.stripeWebhookSecret) {
    res.status(400).json({ error: 'Stripe webhook secret is not configured' });
    return;
  }
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(req.body, req.headers['stripe-signature'] as string, env.stripeWebhookSecret);
  } catch {
    res.status(400).json({ error: 'Invalid signature' });
    return;
  }

  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      const session = event.data.object;
      const paymentId = session.metadata?.paymentId;
      if (paymentId && session.payment_status === 'paid') {
        const intent = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;
        await markPaymentHeld(paymentId, intent);
      }
      break;
    }
    case 'account.updated': {
      const account = event.data.object;
      await prisma.workerProfile.updateMany({
        where: { payoutAccountId: account.id },
        data: { payoutsEnabled: Boolean(account.payouts_enabled) },
      });
      break;
    }
  }
  res.json({ received: true });
}
