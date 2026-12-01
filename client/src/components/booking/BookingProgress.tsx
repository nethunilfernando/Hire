import type { BookingStatus } from '../../types';
import { BOOKING_STEPS } from '../../utils/status';

const OFF_PATH: Partial<Record<BookingStatus, string>> = {
  DECLINED: 'The worker declined this request.',
  CANCELLED: 'This booking was cancelled.',
  DISPUTED: 'This booking is under dispute. An admin will review it.',
  REFUNDED: 'The payment was refunded to the client.',
};

export function BookingProgress({ status }: { status: BookingStatus }) {
  if (OFF_PATH[status]) {
    return <p className="rounded-lg bg-slate-100 px-4 py-3 text-sm text-slate-600">{OFF_PATH[status]}</p>;
  }
  const current = BOOKING_STEPS.findIndex((s) => s.status === status);
  return (
    <ol className="flex items-center">
      {BOOKING_STEPS.map((step, i) => {
        const done = i <= current;
        return (
          <li key={step.status} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${done ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-500'}`}
              >
                {done ? '✓' : i + 1}
              </span>
              <span className={`hidden text-xs sm:block ${done ? 'text-slate-800' : 'text-slate-400'}`}>{step.label}</span>
            </div>
            {i < BOOKING_STEPS.length - 1 && (
              <span className={`mx-1 mb-0 h-0.5 flex-1 sm:mb-5 ${i < current ? 'bg-brand-600' : 'bg-slate-200'}`} />
            )}
          </li>
        );
      })}
    </ol>
  );
}
