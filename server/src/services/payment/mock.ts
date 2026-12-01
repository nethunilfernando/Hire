import crypto from 'node:crypto';
import type { PaymentProvider } from './types.js';

// Simulates a payment gateway so the full flow works locally without any keys.
export const mockProvider: PaymentProvider = {
  name: 'mock',
  async createCheckout() {
    return {};
  },
  async release() {
    return { transferId: `mock_tr_${crypto.randomUUID()}` };
  },
  async refund() {},
};
