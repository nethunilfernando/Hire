import { useSearchParams } from 'react-router';
import { PageTitle } from '../../components/common/Card';
import { AdminBookings } from './AdminBookings';
import { AdminCategories } from './AdminCategories';
import { AdminDisputes } from './AdminDisputes';
import { AdminOverview } from './AdminOverview';
import { AdminUsers } from './AdminUsers';

const TABS = {
  overview: { label: 'Overview', Component: AdminOverview },
  disputes: { label: 'Disputes', Component: AdminDisputes },
  users: { label: 'Users', Component: AdminUsers },
  categories: { label: 'Categories', Component: AdminCategories },
  bookings: { label: 'Bookings', Component: AdminBookings },
};

type Tab = keyof typeof TABS;

export function AdminPage() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) in TABS ? (params.get('tab') as Tab) : 'overview';
  const { Component } = TABS[tab];

  return (
    <>
      <PageTitle title="Admin panel" />
      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setParams({ tab: t })}
            className={`whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium ${tab === t ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            {TABS[t].label}
          </button>
        ))}
      </div>
      <Component />
    </>
  );
}
