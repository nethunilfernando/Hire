import { useEffect, useState } from 'react';
import { paymentApi } from '../services/api';
import type { PaymentConfig } from '../types';

let cached: Promise<PaymentConfig> | null = null;

/** Site-wide currency and payment provider, fetched once. */
export function usePaymentConfig() {
  const [config, setConfig] = useState<PaymentConfig>({ provider: 'mock', currency: 'usd', platformFeePercent: 10 });
  useEffect(() => {
    cached ??= paymentApi.config();
    cached.then(setConfig).catch(() => {
      cached = null;
    });
  }, []);
  return config;
}
