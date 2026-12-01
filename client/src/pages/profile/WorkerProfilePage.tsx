import { useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { BookingForm } from '../../components/booking/BookingForm';
import { Alert } from '../../components/common/Alert';
import { Avatar } from '../../components/common/Avatar';
import { Button, ButtonLink } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Loader } from '../../components/common/Loader';
import { Modal } from '../../components/common/Modal';
import { Stars } from '../../components/common/Stars';
import { PortfolioGrid } from '../../components/profile/PortfolioGrid';
import { SpecialityTags } from '../../components/profile/SpecialityTags';
import { RateLabel } from '../../components/profile/WorkerCard';
import { ReviewList } from '../../components/reviews/ReviewList';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { messageApi, workerApi } from '../../services/api';
import { formatDate } from '../../utils/format';

export function WorkerProfilePage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const { data: worker, error, loading } = useAsync(() => workerApi.get(id), [id]);
  const { data: reviews } = useAsync(() => workerApi.reviews(id), [id]);
  const [actionError, setActionError] = useState('');
  const [messaging, setMessaging] = useState(false);
  const bookingOpen = params.get('book') === '1';

  if (loading) return <Loader />;
  if (error || !worker) return <Alert type="error">{error ?? 'Worker not found'}</Alert>;

  const isMe = user?.id === worker.userId;

  function requireLogin() {
    navigate('/login', { state: { from: location.pathname + location.search } });
  }

  async function message() {
    if (!user) return requireLogin();
    setMessaging(true);
    try {
      const conversation = await messageApi.start(worker!.userId);
      navigate(`/messages/${conversation.id}`);
    } catch (err) {
      setActionError((err as Error).message);
      setMessaging(false);
    }
  }

  function openBooking() {
    if (!user) return navigate('/login', { state: { from: `${location.pathname}?book=1` } });
    setParams({ book: '1' }, { replace: true });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <Card>
          <div className="flex flex-col gap-5 sm:flex-row">
            <Avatar name={worker.user.name} src={worker.user.avatarUrl} size="lg" />
            <div className="flex-1">
              <h1 className="flex items-center gap-2 text-2xl font-bold">
                {worker.user.name}
                {worker.isVerified && (
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">✔ Verified</span>
                )}
              </h1>
              <p className="mt-1 text-lg text-slate-700">{worker.headline}</p>
              <p className="mt-2 text-sm text-slate-500">
                {worker.category.icon} {worker.category.name} · 📍 {worker.location} · {worker.experienceYears} yrs experience
              </p>
              <div className="mt-3">
                <Stars value={worker.ratingAvg} count={worker.ratingCount} size="text-base" />
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-lg font-semibold">About</h2>
          <p className="whitespace-pre-line text-slate-700">{worker.bio}</p>
          {worker.specialities.length > 0 && (
            <>
              <h3 className="mb-2 mt-5 text-sm font-semibold text-slate-500">Specialities</h3>
              <SpecialityTags items={worker.specialities} />
            </>
          )}
          {worker.skills.length > 0 && (
            <>
              <h3 className="mb-2 mt-5 text-sm font-semibold text-slate-500">Skills</h3>
              <div className="flex flex-wrap gap-1.5">
                {worker.skills.map((s) => (
                  <span key={s} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-700">{s}</span>
                ))}
              </div>
            </>
          )}
        </Card>

        <Card>
          <h2 className="mb-4 text-lg font-semibold">Portfolio</h2>
          <PortfolioGrid items={worker.portfolio} />
        </Card>

        <Card>
          <h2 className="mb-2 text-lg font-semibold">Reviews ({worker.ratingCount})</h2>
          <ReviewList reviews={reviews ?? []} />
        </Card>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <Card>
          <p className="text-2xl">
            <RateLabel hourlyRate={worker.hourlyRate} fixedRateFrom={worker.fixedRateFrom} />
          </p>
          {worker.hourlyRate != null && worker.fixedRateFrom != null && (
            <p className="text-sm text-slate-500">
              Fixed jobs from <RateLabel hourlyRate={null} fixedRateFrom={worker.fixedRateFrom} />
            </p>
          )}
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Jobs completed</dt><dd>{worker.completedJobs ?? 0}</dd></div>
            {worker.availability && <div className="flex justify-between gap-4"><dt className="text-slate-500">Availability</dt><dd className="text-right">{worker.availability}</dd></div>}
            <div className="flex justify-between"><dt className="text-slate-500">Member since</dt><dd>{formatDate(worker.user.createdAt)}</dd></div>
          </dl>
          <div className="mt-5 space-y-2">
            <Alert type="error">{actionError}</Alert>
            {isMe ? (
              <ButtonLink to="/profile/edit" className="w-full">Edit my profile</ButtonLink>
            ) : (
              <>
                {worker.isAvailable ? (
                  <Button className="w-full" onClick={openBooking}>Request a booking</Button>
                ) : (
                  <Alert type="warning">Not taking new jobs right now</Alert>
                )}
                <Button variant="secondary" className="w-full" loading={messaging} onClick={message}>
                  💬 Send a message
                </Button>
              </>
            )}
          </div>
        </Card>
      </aside>

      {bookingOpen && user && !isMe && (
        <Modal title={`Book ${worker.user.name}`} onClose={() => setParams({}, { replace: true })}>
          <BookingForm workerId={worker.userId} workerName={worker.user.name} />
        </Modal>
      )}
    </div>
  );
}
