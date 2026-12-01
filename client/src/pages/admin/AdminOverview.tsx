import { Card } from '../../components/common/Card';
import { Loader } from '../../components/common/Loader';
import { useAsync } from '../../hooks/useAsync';
import { usePaymentConfig } from '../../hooks/usePaymentConfig';
import { adminApi } from '../../services/api';
import { formatMoney } from '../../utils/format';

export function AdminOverview() {
  const { currency, provider } = usePaymentConfig();
  const { data } = useAsync(() => adminApi.stats(), []);
  if (!data) return <Loader />;
  const stats = [
    ['Users', data.users],
    ['Workers', data.workers],
    ['Bookings', data.bookings],
    ['Open disputes', data.openDisputes],
    ['Payment volume', formatMoney(data.volume, currency)],
    ['Platform revenue', formatMoney(data.revenue, currency)],
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {stats.map(([label, value]) => (
          <Card key={label}>
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-bold">{value}</p>
          </Card>
        ))}
      </div>
      <p className="text-sm text-slate-500">
        Payment provider: <strong>{provider}</strong>
      </p>
    </div>
  );
}
