import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { Alert } from '../../components/common/Alert';
import { Button } from '../../components/common/Button';
import { Card, PageTitle } from '../../components/common/Card';
import { Loader } from '../../components/common/Loader';
import { MockCardForm } from '../../components/payment/MockCardForm';
import { PaymentSummary } from '../../components/payment/PaymentSummary';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { bookingApi, paymentApi } from '../../services/api';
import { formatMoney } from '../../utils/format';

export function CheckoutPage() {
  const { bookingId = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: booking, error, loading } = useAsync(() => bookingApi.get(bookingId), [bookingId]);
  const [mode, setMode] = useState<'start' | 'mock'>('start');
  const [payError, setPayError] = useState('');
  const [starting, setStarting] = useState(false);

  if (loading) return <Loader />;
  if (error || !booking) return <Alert type="error">{error ?? 'Booking not found'}</Alert>;
  if (booking.clientId !== user?.id || booking.status !== 'ACCEPTED') return <Navigate to={`/bookings/${bookingId}`} replace />;

  const amount = formatMoney(booking.agreedPrice, booking.currency);

  async function start() {
    setStarting(true);
    setPayError('');
    try {
      const res = await paymentApi.checkout(bookingId);
      if (res.provider === 'stripe' && res.url) window.location.href = res.url;
      else setMode('mock');
    } catch (err) {
      setPayError((err as Error).message);
    } finally {
      setStarting(false);
    }
  }

  async function payMock() {
    try {
      await paymentApi.confirmMock(bookingId);
      navigate(`/checkout/${bookingId}/success`);
    } catch (err) {
      setPayError((err as Error).message);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Checkout" subtitle="Secure payment, held until the job is complete." />
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-semibold">Summary</h2>
          <PaymentSummary booking={booking} />
        </Card>
        <Card className="space-y-4">
          <h2 className="font-semibold">Payment</h2>
          <Alert type="error">{payError}</Alert>
          {mode === 'mock' ? (
            <MockCardForm amountLabel={amount} onPay={payMock} />
          ) : (
            <Button className="w-full" loading={starting} onClick={start}>
              Pay {amount} securely
            </Button>
          )}
        </Card>
      </div>
    </div>
  );
}
