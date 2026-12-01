import type { Booking } from '../../types';
import { formatDate, formatMoney } from '../../utils/format';

export function PaymentSummary({ booking }: { booking: Booking }) {
  return (
    <dl className="space-y-3 text-sm">
      <div className="flex justify-between">
        <dt className="text-slate-500">Job</dt>
        <dd className="font-medium">{booking.title}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-slate-500">Worker</dt>
        <dd>{booking.worker.name}</dd>
      </div>
      {booking.scheduledDate && (
        <div className="flex justify-between">
          <dt className="text-slate-500">Date</dt>
          <dd>{formatDate(booking.scheduledDate)}</dd>
        </div>
      )}
      <div className="flex justify-between border-t border-slate-200 pt-3 text-base">
        <dt className="font-semibold">Total</dt>
        <dd className="font-bold">{formatMoney(booking.agreedPrice, booking.currency)}</dd>
      </div>
      <p className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800">
        🔒 Your payment is held by Hire and only released to the worker after you confirm the job is complete.
      </p>
    </dl>
  );
}
