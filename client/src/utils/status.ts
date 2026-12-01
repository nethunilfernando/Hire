import type { BookingStatus } from '../types';

export const STATUS_LABEL: Record<BookingStatus, string> = {
  REQUESTED: 'Requested',
  ACCEPTED: 'Awaiting payment',
  DECLINED: 'Declined',
  CANCELLED: 'Cancelled',
  PAID: 'Paid',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Awaiting confirmation',
  DISPUTED: 'Disputed',
  RELEASED: 'Completed',
  REFUNDED: 'Refunded',
};

export const STATUS_STYLE: Record<BookingStatus, string> = {
  REQUESTED: 'bg-amber-100 text-amber-800',
  ACCEPTED: 'bg-sky-100 text-sky-800',
  DECLINED: 'bg-slate-200 text-slate-700',
  CANCELLED: 'bg-slate-200 text-slate-700',
  PAID: 'bg-indigo-100 text-indigo-800',
  IN_PROGRESS: 'bg-violet-100 text-violet-800',
  COMPLETED: 'bg-teal-100 text-teal-800',
  DISPUTED: 'bg-red-100 text-red-800',
  RELEASED: 'bg-emerald-100 text-emerald-800',
  REFUNDED: 'bg-orange-100 text-orange-800',
};

/** The happy path, in order, for the progress tracker. */
export const BOOKING_STEPS: { status: BookingStatus; label: string }[] = [
  { status: 'REQUESTED', label: 'Requested' },
  { status: 'ACCEPTED', label: 'Accepted' },
  { status: 'PAID', label: 'Paid' },
  { status: 'IN_PROGRESS', label: 'In progress' },
  { status: 'COMPLETED', label: 'Done' },
  { status: 'RELEASED', label: 'Paid out' },
];
