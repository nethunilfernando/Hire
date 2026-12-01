import { useState } from 'react';
import { Alert } from '../../components/common/Alert';
import { Button } from '../../components/common/Button';
import { Loader } from '../../components/common/Loader';
import { useAsync } from '../../hooks/useAsync';
import { paymentApi } from '../../services/api';

export function PayoutSettings() {
  const { data, error, loading } = useAsync(() => paymentApi.connectStatus(), []);
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState('');

  async function connect() {
    setConnecting(true);
    try {
      window.location.href = (await paymentApi.connectOnboard()).url;
    } catch (err) {
      setConnectError((err as Error).message);
      setConnecting(false);
    }
  }

  if (loading) return <Loader />;
  if (error) return <Alert type="error">{error}</Alert>;
  if (!data?.required) {
    return (
      <Alert type="info">
        Payments are in <strong>test mode</strong>, so payouts are simulated and you don't need to set anything up. When the site
        uses Stripe, you'll connect your bank account here to receive payments.
      </Alert>
    );
  }
  return (
    <div className="space-y-4">
      {data.enabled ? (
        <Alert type="success">✔ Your payout account is connected. Payments for completed jobs are sent to it automatically.</Alert>
      ) : (
        <Alert type="warning">Connect a payout account to accept paid bookings. It takes a few minutes with Stripe.</Alert>
      )}
      <Alert type="error">{connectError}</Alert>
      <Button onClick={connect} loading={connecting} variant={data.enabled ? 'secondary' : 'primary'}>
        {data.enabled ? 'Update payout details' : 'Connect payout account'}
      </Button>
    </div>
  );
}
