import type { Review } from '../../types';
import { formatDate } from '../../utils/format';
import { Avatar } from '../common/Avatar';
import { Stars } from '../common/Stars';

export function ReviewList({ reviews }: { reviews: Review[] }) {
  if (!reviews.length) return <p className="text-sm text-slate-500">No reviews yet.</p>;
  return (
    <ul className="divide-y divide-slate-100">
      {reviews.map((r) => (
        <li key={r.id} className="flex gap-3 py-4">
          {r.author && <Avatar name={r.author.name} src={r.author.avatarUrl} size="sm" />}
          <div className="flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">{r.author?.name}</p>
              <span className="text-xs text-slate-400">{formatDate(r.createdAt)}</span>
            </div>
            <Stars value={r.rating} />
            {r.booking && <p className="text-xs text-slate-400">{r.booking.title}</p>}
            <p className="mt-1 text-sm text-slate-700">{r.comment}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
