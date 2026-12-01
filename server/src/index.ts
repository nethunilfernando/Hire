import { env } from './config/env.js';
import { createApp } from './app.js';
import { autoReleaseCompleted } from './services/booking.service.js';
import { paymentProvider } from './services/payment/index.js';

const app = createApp();

app.listen(env.port, () => {
  console.log(`Hire API running on http://localhost:${env.port}`);
  console.log(`Payments: ${paymentProvider.name}${paymentProvider.name === 'mock' ? ' (set STRIPE_SECRET_KEY to use Stripe)' : ''}`);
});

// Release payments for completed jobs the client never confirmed.
const HOUR = 60 * 60 * 1000;
setInterval(() => void autoReleaseCompleted(), HOUR);
void autoReleaseCompleted();
