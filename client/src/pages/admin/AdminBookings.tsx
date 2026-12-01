import { useState } from 'react';
import { BookingStatusBadge } from '../../components/booking/BookingStatusBadge';
import { Select } from '../../components/common/Field';
import { Loader } from '../../components/common/Loader';
import { useAsync } from '../../hooks/useAsync';
import { adminApi } from '../../services/api';
import type { BookingStatus } from '../../types';
import { formatDate, formatMoney } from '../../utils/format';
import { STATUS_LABEL } from '../../utils/status';

export function AdminBookings() {
  const [status, setStatus] = useState<BookingStatus | ''>('');
  const { data } = useAsync(() => adminApi.bookings(status || undefined), [status]);

  return (
    <div className="space-y-4">
      <div className="max-w-xs">
        <Select value={status} onChange={(e) => setStatus(e.target.value as BookingStatus | '')}>
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABEL).map(([k, label]) => (
            <option key={k} value={k}>{label}</option>
          ))}
        </Select>
      </div>
      {!data ? (
        <Loader />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Job</th>
                <th className="px-4 py-3">Client → Worker</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3 font-medium">{b.title}</td>
                  <td className="px-4 py-3 text-slate-600">{b.client.name} → {b.worker.name}</td>
                  <td className="px-4 py-3">{formatMoney(b.agreedPrice, b.currency)}</td>
                  <td className="px-4 py-3"><BookingStatusBadge status={b.status} /></td>
                  <td className="px-4 py-3 text-slate-500">{formatDate(b.updatedAt)}</td>
                </tr>
              ))}
              {data.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No bookings</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
