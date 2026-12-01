import { env } from '../config/env.js';

/** Platform fee for an amount in minor units (cents). */
export function platformFee(amount: number) {
  return Math.round((amount * env.platformFeePercent) / 100);
}
