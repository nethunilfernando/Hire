import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { BookingCard } from '../../components/booking/BookingCard';
import { Alert } from '../../components/common/Alert';
import { ButtonLink } from '../../components/common/Button';
import { Card, PageTitle } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { Loader } from '../../components/common/Loader';
import { Stars } from '../../components/common/Stars';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { usePaymentConfig } from '../../hooks/usePaymentConfig';
import { dashboardApi } from '../../services/api';
import type { BookingStatus } from '../../types';
import { formatMoney } from '../../utils/format';

function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <Card>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </Card>
  );
}

const sum = (counts: Partial<Record<BookingStatus, number>>, keys: BookingStatus[]) =>
  keys.reduce((n, k) => n + (counts[k] ?? 0), 0);

export function DashboardPage() {
  const { user } = useAuth();
  const { currency } = usePaymentConfig();
  const { data, error, loading } = useAsync(() => dashboardApi.get(), []);

  if (loading) return <Loader />;
  if (error || !data || !user) return <Alert type="error">{error}</Alert>;
  const { client, worker } = data;

  return (
    <div className="space-y-10">
      <PageTitle
        title={`Hi, ${user.name.split(' ')[0]} 👋`}
        subtitle="Here's what's happening with your jobs."
        action={<ButtonLink to="/search">Find a worker</ButtonLink>}
      />

      {worker ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">As a worker</h2>
            <Link to={`/workers/${worker.profile.id}`} className="text-sm text-brand-600 hover:underline">View my profile</Link>
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label="Earned" value={formatMoney(worker.earned, currency)} hint="After platform fees" />
            <Stat label="On hold" value={formatMoney(worker.pending, currency)} hint="Released when jobs are confirmed" />
            <Stat label="New requests" value={worker.counts.REQUESTED ?? 0} />
            <Stat label="Rating" value={<Stars value={worker.profile.ratingAvg} count={worker.profile.ratingCount} size="text-lg" />} />
          </div>
          {!worker.profile.isAvailable && (
            <Alert type="warning">
              Your profile is set to unavailable, so clients can't book you. <Link to="/profile/edit" className="underline">Change this</Link>
            </Alert>
          )}
          {worker.recent.length ? (
            <div className="space-y-3">
              {worker.recent.map((b) => <BookingCard key={b.id} booking={b} me={user.id} />)}
            </div>
          ) : (
            <EmptyState title="No jobs yet">Complete your profile and add portfolio items to get noticed.</EmptyState>
          )}
        </section>
      ) : (
        <Card className="flex flex-col items-start justify-between gap-4 bg-brand-50 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold">Want to earn with your skills?</h2>
            <p className="text-sm text-slate-600">Create a worker profile and start receiving job requests.</p>
          </div>
          <ButtonLink to="/profile/edit">Become a worker</ButtonLink>
        </Card>
      )}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">As a client</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="Active jobs" value={sum(client.counts, ['REQUESTED', 'ACCEPTED', 'PAID', 'IN_PROGRESS', 'COMPLETED'])} />
          <Stat label="Awaiting your payment" value={client.counts.ACCEPTED ?? 0} />
          <Stat label="Awaiting your confirmation" value={client.counts.COMPLETED ?? 0} />
          <Stat label="Total spent" value={formatMoney(client.spent, currency)} />
        </div>
        {client.recent.length ? (
          <div className="space-y-3">
            {client.recent.map((b) => <BookingCard key={b.id} booking={b} me={user.id} />)}
          </div>
        ) : (
          <EmptyState title="You haven't hired anyone yet">
            <Link to="/categories" className="text-brand-600 hover:underline">Browse categories</Link> to find the right person.
          </EmptyState>
        )}
      </section>
    </div>
  );
}
