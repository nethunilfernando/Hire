import { useState } from 'react';
import { Alert } from '../../components/common/Alert';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { TextArea } from '../../components/common/Field';
import { Loader } from '../../components/common/Loader';
import { useAsync } from '../../hooks/useAsync';
import { adminApi } from '../../services/api';
import type { AdminDispute } from '../../types';
import { formatDateTime, formatMoney } from '../../utils/format';

function DisputeCard({ dispute, onResolved }: { dispute: AdminDispute; onResolved: () => void }) {
  const [resolution, setResolution] = useState('');
  const [busy, setBusy] = useState<'refund' | 'release' | null>(null);
  const [error, setError] = useState('');
  const b = dispute.booking;

  async function resolve(outcome: 'refund' | 'release') {
    if (resolution.trim().length < 3) return setError('Write a short explanation for both parties first');
    setBusy(outcome);
    setError('');
    try {
      await adminApi.resolveDispute(dispute.id, outcome, resolution);
      onResolved();
    } catch (err) {
      setError((err as Error).message);
      setBusy(null);
    }
  }

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap justify-between gap-2">
        <div>
          <p className="font-semibold">{b.title}</p>
          <p className="text-sm text-slate-500">
            {b.client.name} (client) vs {b.worker.name} (worker) · {formatMoney(b.agreedPrice, b.currency)}
          </p>
        </div>
        <span className={`h-fit rounded-full px-2.5 py-0.5 text-xs font-semibold ${dispute.status === 'OPEN' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'}`}>
          {dispute.status.replace('_', ' ').toLowerCase()}
        </span>
      </div>
      <p className="text-sm"><span className="text-slate-500">Opened by {dispute.openedBy.name} on {formatDateTime(dispute.createdAt)}:</span> {dispute.reason}</p>
      <p className="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-600">{b.description}</p>
      {dispute.status === 'OPEN' ? (
        <>
          <Alert type="error">{error}</Alert>
          <TextArea placeholder="Resolution (shown to both parties)" value={resolution} onChange={(e) => setResolution(e.target.value)} />
          <div className="flex gap-2">
            <Button variant="danger" loading={busy === 'refund'} onClick={() => resolve('refund')}>Refund client</Button>
            <Button loading={busy === 'release'} onClick={() => resolve('release')}>Release to worker</Button>
          </div>
        </>
      ) : (
        <p className="text-sm"><span className="text-slate-500">Resolution:</span> {dispute.resolution}</p>
      )}
    </Card>
  );
}

export function AdminDisputes() {
  const { data, reload } = useAsync(() => adminApi.disputes(), []);
  if (!data) return <Loader />;
  if (!data.length) return <EmptyState title="No disputes 🎉" />;
  return (
    <div className="space-y-4">
      {data.map((d) => <DisputeCard key={d.id} dispute={d} onResolved={reload} />)}
    </div>
  );
}
