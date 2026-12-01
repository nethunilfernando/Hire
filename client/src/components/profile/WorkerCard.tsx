import { Link } from 'react-router';
import { usePaymentConfig } from '../../hooks/usePaymentConfig';
import type { WorkerCard as Worker } from '../../types';
import { formatMoney } from '../../utils/format';
import { Avatar } from '../common/Avatar';
import { Stars } from '../common/Stars';
import { SpecialityTags } from './SpecialityTags';

export function RateLabel({ hourlyRate, fixedRateFrom }: { hourlyRate: number | null; fixedRateFrom: number | null }) {
  const { currency } = usePaymentConfig();
  if (hourlyRate != null) return <span><strong>{formatMoney(hourlyRate, currency)}</strong>/hr</span>;
  if (fixedRateFrom != null) return <span>From <strong>{formatMoney(fixedRateFrom, currency)}</strong></span>;
  return null;
}

export function WorkerCard({ worker }: { worker: Worker }) {
  return (
    <Link
      to={`/workers/${worker.id}`}
      className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="flex items-start gap-3">
        <Avatar name={worker.user.name} src={worker.user.avatarUrl} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 font-semibold text-slate-900">
            <span className="truncate">{worker.user.name}</span>
            {worker.isVerified && <span title="Verified" className="text-brand-600">✔</span>}
          </p>
          <p className="truncate text-sm text-slate-500">
            {worker.category.icon} {worker.category.name} · {worker.location}
          </p>
        </div>
      </div>
      <p className="mt-3 line-clamp-2 text-sm text-slate-700">{worker.headline}</p>
      <div className="mt-3">
        <SpecialityTags items={worker.specialities} max={3} />
      </div>
      <div className="mt-auto flex items-center justify-between pt-4 text-sm">
        <Stars value={worker.ratingAvg} count={worker.ratingCount} />
        <RateLabel hourlyRate={worker.hourlyRate} fixedRateFrom={worker.fixedRateFrom} />
      </div>
      {!worker.isAvailable && <p className="mt-2 text-xs text-amber-700">Not taking new jobs right now</p>}
    </Link>
  );
}
