import { useSearchParams } from 'react-router';
import { BookingCard } from '../../components/booking/BookingCard';
import { Alert } from '../../components/common/Alert';
import { PageTitle } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { Loader } from '../../components/common/Loader';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { bookingApi } from '../../services/api';

type View = 'client' | 'worker' | 'all';

export function BookingsPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const view = (params.get('as') as View) ?? 'all';
  const { data, error, loading } = useAsync(() => bookingApi.list(view), [view]);
  if (!user) return null;

  const tabs: { id: View; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'client', label: 'Jobs I hired for' },
    ...(user.workerProfileId ? [{ id: 'worker' as const, label: 'Jobs I work on' }] : []),
  ];

  return (
    <>
      <PageTitle title="Bookings" subtitle="Track every job from request to payment." />
      <div className="mb-4 flex gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setParams(t.id === 'all' ? {} : { as: t.id })}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${view === t.id ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <Alert type="error">{error}</Alert>
      {loading ? (
        <Loader />
      ) : data?.length ? (
        <div className="space-y-3">
          {data.map((b) => (
            <BookingCard key={b.id} booking={b} me={user.id} />
          ))}
        </div>
      ) : (
        <EmptyState title="No bookings yet">Find a worker and send them a booking request to get started.</EmptyState>
      )}
    </>
  );
}
