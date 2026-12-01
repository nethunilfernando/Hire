import { Link } from 'react-router';
import type { Booking } from '../../types';
import { formatDate, formatMoney } from '../../utils/format';
import { Avatar } from '../common/Avatar';
import { BookingStatusBadge } from './BookingStatusBadge';

export function BookingCard({ booking, me }: { booking: Booking; me: string }) {
  const isClient = booking.clientId === me;
  const other = isClient ? booking.worker : booking.client;
  return (
    <Link
      to={`/bookings/${booking.id}`}
      className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md"
    >
      <Avatar name={other.name} src={other.avatarUrl} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-slate-900">{booking.title}</p>
        <p className="text-sm text-slate-500">
          {isClient ? 'Worker' : 'Client'}: {other.name}
          {booking.scheduledDate && <> · {formatDate(booking.scheduledDate)}</>}
        </p>
      </div>
      <div className="text-right">
        <p className="font-semibold">{formatMoney(booking.agreedPrice, booking.currency)}</p>
        <BookingStatusBadge status={booking.status} />
      </div>
    </Link>
  );
}
