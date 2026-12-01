import { useState } from 'react';
import { Link } from 'react-router';
import { Alert } from '../../components/common/Alert';
import { Input } from '../../components/common/Field';
import { Loader } from '../../components/common/Loader';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { adminApi } from '../../services/api';
import { formatDate } from '../../utils/format';

export function AdminUsers() {
  const { user: me } = useAuth();
  const [q, setQ] = useState('');
  const debounced = useDebounce(q);
  const { data, error, reload } = useAsync(() => adminApi.users(debounced), [debounced]);
  const [actionError, setActionError] = useState('');

  async function run(action: Promise<unknown>) {
    setActionError('');
    try {
      await action;
      await reload();
    } catch (err) {
      setActionError((err as Error).message);
    }
  }

  const btn = 'rounded-md px-2 py-1 text-xs font-medium ring-1 ring-slate-200 hover:bg-slate-50';

  return (
    <div className="space-y-4">
      <Input placeholder="Search by name or email" value={q} onChange={(e) => setQ(e.target.value)} />
      <Alert type="error">{error || actionError}</Alert>
      {!data ? (
        <Loader />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Worker</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((u) => (
                <tr key={u.id} className={u.isBanned ? 'bg-red-50' : ''}>
                  <td className="px-4 py-3">
                    <p className="font-medium">
                      {u.name} {u.role === 'ADMIN' && <span className="ml-1 rounded bg-slate-800 px-1.5 text-[10px] text-white">ADMIN</span>}
                      {u.isBanned && <span className="ml-1 rounded bg-red-600 px-1.5 text-[10px] text-white">BANNED</span>}
                    </p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    {u.workerProfile ? (
                      <Link to={`/workers/${u.workerProfile.id}`} className="text-brand-600 hover:underline">
                        {u.workerProfile.isVerified ? '✔ Verified' : 'Unverified'}
                      </Link>
                    ) : (
                      <span className="text-slate-400">n/a</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-500">{formatDate(u.createdAt)}</td>
                  <td className="space-x-1 whitespace-nowrap px-4 py-3">
                    {u.workerProfile && (
                      <button className={btn} onClick={() => run(adminApi.verifyWorker(u.workerProfile!.id, !u.workerProfile!.isVerified))}>
                        {u.workerProfile.isVerified ? 'Unverify' : 'Verify'}
                      </button>
                    )}
                    {u.id !== me?.id && (
                      <>
                        <button className={btn} onClick={() => run(adminApi.updateUser(u.id, { isBanned: !u.isBanned }))}>
                          {u.isBanned ? 'Unban' : 'Ban'}
                        </button>
                        <button className={btn} onClick={() => run(adminApi.updateUser(u.id, { role: u.role === 'ADMIN' ? 'USER' : 'ADMIN' }))}>
                          {u.role === 'ADMIN' ? 'Remove admin' : 'Make admin'}
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
