import type { Booking, Payment } from '@prisma/client';

export interface CheckoutInput {
  booking: Booking;
  payment: Payment;
  clientEmail: string;
}

export interface PaymentProvider {
  name: 'mock' | 'stripe';
  /** Start a payment. Returns a URL to redirect to, or nothing if the client confirms in-app (mock). */
  createCheckout(input: CheckoutInput): Promise<{ sessionId?: string; url?: string }>;
  /** Send the worker's share of a held payment to their payout account. */
  release(payment: Payment, payoutAccountId: string | null): Promise<{ transferId: string | null }>;
  /** Return a held payment to the client. */
  refund(payment: Payment): Promise<void>;
}
