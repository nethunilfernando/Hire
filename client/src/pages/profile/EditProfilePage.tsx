import { useSearchParams } from 'react-router';
import { Alert } from '../../components/common/Alert';
import { ButtonLink } from '../../components/common/Button';
import { Card, PageTitle } from '../../components/common/Card';
import { Loader } from '../../components/common/Loader';
import { useAsync } from '../../hooks/useAsync';
import { categoryApi, workerApi } from '../../services/api';
import { AccountSettings } from './AccountSettings';
import { PayoutSettings } from './PayoutSettings';
import { PortfolioManager } from './PortfolioManager';
import { WorkerProfileForm } from './WorkerProfileForm';

const TABS = [
  { id: 'worker', label: 'Worker profile' },
  { id: 'portfolio', label: 'Portfolio', needsProfile: true },
  { id: 'payouts', label: 'Payouts', needsProfile: true },
  { id: 'account', label: 'Account' },
] as const;

export function EditProfilePage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? (params.get('payout') ? 'payouts' : 'worker');
  const { data: profile, setData: setProfile, loading, error } = useAsync(() => workerApi.myProfile(), []);
  const { data: categories } = useAsync(() => categoryApi.list(), []);

  if (loading) return <Loader />;

  return (
    <>
      <PageTitle
        title={profile ? 'Edit your profile' : 'Become a worker'}
        subtitle={profile ? 'Keep your profile up to date to get more jobs.' : 'Create a profile so clients can find and hire you.'}
        action={profile && <ButtonLink to={`/workers/${profile.id}`} variant="secondary">View public profile</ButtonLink>}
      />
      {params.get('welcome') && !profile && (
        <div className="mb-4">
          <Alert type="success">Welcome to Hire! Fill in your worker profile so clients can find you.</Alert>
        </div>
      )}
      <Alert type="error">{error}</Alert>
      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
        {TABS.filter((t) => !('needsProfile' in t) || profile).map((t) => (
          <button
            key={t.id}
            onClick={() => setParams({ tab: t.id })}
            className={`whitespace-nowrap border-b-2 px-4 py-2 text-sm font-medium ${tab === t.id ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <Card>
        {tab === 'worker' && <WorkerProfileForm profile={profile} categories={categories ?? []} onSaved={setProfile} />}
        {tab === 'portfolio' && profile && (
          <PortfolioManager items={profile.portfolio} onChange={(portfolio) => setProfile({ ...profile, portfolio })} />
        )}
        {tab === 'payouts' && profile && <PayoutSettings />}
        {tab === 'account' && <AccountSettings />}
      </Card>
    </>
  );
}
