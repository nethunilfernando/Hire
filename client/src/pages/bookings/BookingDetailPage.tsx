import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { BookingProgress } from '../../components/booking/BookingProgress';
import { BookingStatusBadge } from '../../components/booking/BookingStatusBadge';
import { Alert } from '../../components/common/Alert';
import { Avatar } from '../../components/common/Avatar';
import { Button, ButtonLink } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { TextArea } from '../../components/common/Field';
import { Loader } from '../../components/common/Loader';
import { Modal } from '../../components/common/Modal';
import { Stars } from '../../components/common/Stars';
import { ReviewForm } from '../../components/reviews/ReviewForm';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { bookingApi, messageApi, type BookingAction } from '../../services/api';
import type { Booking } from '../../types';
import { formatDate, formatDateTime, formatMoney } from '../../utils/format';

function DisputeForm({ bookingId, onDone }: { bookingId: string; onDone: (b: Booking) => void }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      onDone(await bookingApi.dispute(bookingId, reason));
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-slate-500">
        The payment stays on hold while an admin looks into it. Explain what went wrong.
      </p>
      <Alert type="error">{error}</Alert>
      <TextArea required minLength={10} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="What happened?" />
      <Button type="submit" variant="danger" loading={saving}>Open dispute</Button>
    </form>
  );
}

export function BookingDetailPage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: booking, setData, error, loading } = useAsync(() => bookingApi.get(id), [id], { pollMs: 10000 });
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [disputeOpen, setDisputeOpen] = useState(false);

  if (loading) return <Loader />;
  if (error || !booking || !user) return <Alert type="error">{error ?? 'Booking not found'}</Alert>;

  const isClient = booking.clientId === user.id;
  const isWorker = booking.workerId === user.id;
  const other = isClient ? booking.worker : booking.client;
  const myReview = booking.reviews.find((r) => r.authorId === user.id);
  const theirReview = booking.reviews.find((r) => r.authorId !== user.id);
  const workerShare = booking.payment ? booking.payment.amount - booking.payment.platformFee : null;
  const canDispute = ['PAID', 'IN_PROGRESS', 'COMPLETED'].includes(booking.status);

  async function act(action: BookingAction, confirmText?: string) {
    if (confirmText && !confirm(confirmText)) return;
    setBusy(action);
    setActionError('');
    try {
      setData(await bookingApi.action(booking!.id, action));
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function message() {
    if (isClient) {
      const c = await messageApi.start(booking!.workerId);
      navigate(`/messages/${c.id}`);
    } else navigate('/messages');
  }

  const next: Record<string, ReactNode> = {
    REQUESTED: isWorker ? (
      <>
        <p className="text-sm text-slate-600">Review the request. Once you accept, the client will be asked to pay.</p>
        <div className="flex gap-2">
          <Button loading={busy === 'accept'} onClick={() => act('accept')}>Accept job</Button>
          <Button variant="secondary" loading={busy === 'decline'} onClick={() => act('decline', 'Decline this booking?')}>Decline</Button>
        </div>
      </>
    ) : (
      <>
        <p className="text-sm text-slate-600">Waiting for {other.name} to accept your request.</p>
        <Button variant="secondary" loading={busy === 'cancel'} onClick={() => act('cancel', 'Cancel this booking?')}>Cancel request</Button>
      </>
    ),
    ACCEPTED: isClient ? (
      <>
        <p className="text-sm text-slate-600">{other.name} accepted! Pay now to confirm the booking. Your money is held until the job is done.</p>
        <div className="flex gap-2">
          <ButtonLink to={`/checkout/${booking.id}`}>Pay {formatMoney(booking.agreedPrice, booking.currency)}</ButtonLink>
          <Button variant="secondary" loading={busy === 'cancel'} onClick={() => act('cancel', 'Cancel this booking?')}>Cancel</Button>
        </div>
      </>
    ) : (
      <p className="text-sm text-slate-600">Waiting for the client to pay. You'll be notified when payment is received.</p>
    ),
    PAID: isWorker ? (
      <>
        <p className="text-sm text-slate-600">Payment is secured. Start the job when you're ready.</p>
        <div className="flex gap-2">
          <Button loading={busy === 'start'} onClick={() => act('start')}>Start job</Button>
          <Button variant="secondary" loading={busy === 'complete'} onClick={() => act('complete', 'Mark this job as complete?')}>Mark complete</Button>
        </div>
      </>
    ) : (
      <p className="text-sm text-slate-600">Payment received and held safely. {other.name} will start the job soon.</p>
    ),
    IN_PROGRESS: isWorker ? (
      <>
        <p className="text-sm text-slate-600">When the work is done, mark it complete so the client can confirm.</p>
        <Button loading={busy === 'complete'} onClick={() => act('complete', 'Mark this job as complete?')}>Mark complete</Button>
      </>
    ) : (
      <p className="text-sm text-slate-600">{other.name} is working on this job.</p>
    ),
    COMPLETED: isClient ? (
      <>
        <p className="text-sm text-slate-600">
          {other.name} marked the job as complete. If you're happy, confirm to release the payment. If you do nothing, it is released automatically after a few days.
        </p>
        <Button loading={busy === 'confirm'} onClick={() => act('confirm', 'Confirm the job is done and release payment?')}>
          Confirm & release payment
        </Button>
      </>
    ) : (
      <p className="text-sm text-slate-600">Waiting for the client to confirm. Payment is released automatically if they don't respond.</p>
    ),
    RELEASED: (
      <p className="text-sm text-slate-600">
        {isWorker ? `Payment of ${formatMoney(workerShare, booking.currency)} has been released to you.` : 'Job complete and the worker has been paid.'}
      </p>
    ),
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <div>
          <Link to="/bookings" className="text-sm text-slate-500 hover:underline">← All bookings</Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold">{booking.title}</h1>
            <BookingStatusBadge status={booking.status} />
          </div>
        </div>
        <Card>
          <BookingProgress status={booking.status} />
        </Card>

        {(next[booking.status] || canDispute) && (
          <Card className="space-y-3">
            <h2 className="font-semibold">What's next</h2>
            <Alert type="error">{actionError}</Alert>
            {next[booking.status]}
            {canDispute && (
              <button className="block text-sm text-red-600 hover:underline" onClick={() => setDisputeOpen(true)}>
                Something wrong? Open a dispute
              </button>
            )}
          </Card>
        )}

        {booking.dispute && (
          <Card className="space-y-2 border-red-200">
            <h2 className="font-semibold text-red-700">Dispute</h2>
            <p className="text-sm"><span className="text-slate-500">Reason:</span> {booking.dispute.reason}</p>
            {booking.dispute.resolution ? (
              <p className="text-sm"><span className="text-slate-500">Resolution:</span> {booking.dispute.resolution}</p>
            ) : (
              <p className="text-sm text-slate-500">An admin is reviewing this dispute.</p>
            )}
          </Card>
        )}

        <Card>
          <h2 className="mb-2 font-semibold">Job details</h2>
          <p className="whitespace-pre-line text-slate-700">{booking.description}</p>
        </Card>

        {booking.status === 'RELEASED' && (
          <Card className="space-y-4">
            <h2 className="font-semibold">Reviews</h2>
            {myReview ? (
              <div>
                <p className="text-sm text-slate-500">Your review</p>
                <Stars value={myReview.rating} />
                <p className="text-sm">{myReview.comment}</p>
              </div>
            ) : (
              <ReviewForm bookingId={booking.id} targetName={other.name} onDone={() => bookingApi.get(id).then(setData)} />
            )}
            {theirReview && (
              <div className="border-t border-slate-100 pt-4">
                <p className="text-sm text-slate-500">{other.name}'s review of you</p>
                <Stars value={theirReview.rating} />
                <p className="text-sm">{theirReview.comment}</p>
              </div>
            )}
          </Card>
        )}
      </div>

      <aside className="space-y-4">
        <Card className="space-y-4">
          <div className="flex items-center gap-3">
            <Avatar name={other.name} src={other.avatarUrl} />
            <div>
              <p className="text-xs text-slate-500">{isClient ? 'Worker' : 'Client'}</p>
              <p className="font-semibold">{other.name}</p>
            </div>
          </div>
          {isClient && booking.worker.workerProfile && (
            <Link to={`/workers/${booking.worker.workerProfile.id}`} className="block text-sm text-brand-600 hover:underline">View profile</Link>
          )}
          <Button variant="secondary" className="w-full" onClick={message}>💬 Message</Button>
        </Card>
        <Card>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Price</dt><dd className="font-semibold">{formatMoney(booking.agreedPrice, booking.currency)}</dd></div>
            {isWorker && booking.payment && (
              <>
                <div className="flex justify-between"><dt className="text-slate-500">Platform fee</dt><dd>−{formatMoney(booking.payment.platformFee, booking.currency)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">You receive</dt><dd className="font-semibold">{formatMoney(workerShare, booking.currency)}</dd></div>
              </>
            )}
            {booking.scheduledDate && <div className="flex justify-between"><dt className="text-slate-500">Date</dt><dd>{formatDate(booking.scheduledDate)}</dd></div>}
            <div className="flex justify-between"><dt className="text-slate-500">Requested</dt><dd>{formatDateTime(booking.createdAt)}</dd></div>
            {booking.payment && (
              <div className="flex justify-between"><dt className="text-slate-500">Payment</dt><dd className="capitalize">{booking.payment.status.toLowerCase()}</dd></div>
            )}
          </dl>
        </Card>
      </aside>

      {disputeOpen && (
        <Modal title="Open a dispute" onClose={() => setDisputeOpen(false)}>
          <DisputeForm
            bookingId={booking.id}
            onDone={(b) => {
              setData(b);
              setDisputeOpen(false);
            }}
          />
        </Modal>
      )}
    </div>
  );
}
