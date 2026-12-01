import { env } from '../../config/env.js';
import { mockProvider } from './mock.js';
import { stripeProvider } from './stripe.js';
import type { PaymentProvider } from './types.js';

export const paymentProvider: PaymentProvider = env.stripeSecretKey ? stripeProvider : mockProvider;

export const isMockPayments = paymentProvider.name === 'mock';
