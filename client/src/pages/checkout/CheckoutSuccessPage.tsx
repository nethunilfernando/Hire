import { useParams } from 'react-router';
import { Alert } from '../../components/common/Alert';
import { ButtonLink } from '../../components/common/Button';
import { Loader } from '../../components/common/Loader';
import { useAsync } from '../../hooks/useAsync';
import { paymentApi } from '../../services/api';

export function CheckoutSuccessPage() {
  const { bookingId = '' } = useParams();
  // Ask the server to double-check the payment with the provider (covers a delayed webhook).
  const { data: booking, error } = useAsync(() => paymentApi.sync(bookingId), [bookingId], { pollMs: 3000 });

  if (error) return <Alert type="error">{error}</Alert>;
  if (!booking) return <Loader label="Confirming your payment…" />;

  const paid = booking.payment?.status === 'HELD' || booking.status !== 'ACCEPTED';
  return (
    <div className="mx-auto max-w-lg py-12 text-center">
      {paid ? (
        <>
          <div className="text-6xl">🎉</div>
          <h1 className="mt-4 text-2xl font-bold">Payment successful</h1>
          <p className="mt-2 text-slate-600">
            Your payment is held safely. {booking.worker.name} has been notified and will start the job.
          </p>
        </>
      ) : (
        <Loader label="Waiting for payment confirmation…" />
      )}
      <ButtonLink to={`/bookings/${bookingId}`} className="mt-6">View booking</ButtonLink>
    </div>
  );
}
