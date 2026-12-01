import { Link } from 'react-router';
import { ButtonLink } from '../../components/common/Button';
import { CategoryCard } from '../../components/jobs/CategoryCard';
import { WorkerCard } from '../../components/profile/WorkerCard';
import { SearchBar } from '../../components/search/SearchBar';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { categoryApi, workerApi } from '../../services/api';

const steps = [
  { icon: '🔍', title: 'Find', text: 'Browse categories or search by skill, location, price and rating.' },
  { icon: '💬', title: 'Talk', text: 'Message workers, ask questions and agree on the job and price.' },
  { icon: '🔒', title: 'Pay safely', text: 'Pay online. We hold the money until you confirm the job is done.' },
  { icon: '⭐', title: 'Review', text: 'Rate the work so others can find great people too.' },
];

export function HomePage() {
  const { user } = useAuth();
  const { data: categories } = useAsync(() => categoryApi.list(), []);
  const { data: top } = useAsync(() => workerApi.search({ sort: 'rating', page: 1 }), []);

  return (
    <div className="space-y-16">
      <section className="rounded-3xl bg-gradient-to-br from-brand-600 to-indigo-800 px-6 py-16 text-center text-white sm:px-12">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Find the right person for the job</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-brand-100">
          Plumbers, developers, tutors, photographers and more. Hire trusted people near you and pay safely online.
        </p>
        <div className="mt-8 flex justify-center">
          <SearchBar large />
        </div>
      </section>

      <section>
        <div className="mb-6 flex items-end justify-between">
          <h2 className="text-2xl font-bold">Browse categories</h2>
          <Link to="/categories" className="text-sm font-medium text-brand-600 hover:underline">
            View all →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {categories?.slice(0, 8).map((c) => <CategoryCard key={c.id} category={c} />)}
        </div>
      </section>

      <section>
        <h2 className="mb-6 text-2xl font-bold">How it works</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <div key={s.title} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="text-3xl">{s.icon}</div>
              <h3 className="mt-3 font-semibold">
                {i + 1}. {s.title}
              </h3>
              <p className="mt-1 text-sm text-slate-500">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {!!top?.items.length && (
        <section>
          <div className="mb-6 flex items-end justify-between">
            <h2 className="text-2xl font-bold">Top rated workers</h2>
            <Link to="/search" className="text-sm font-medium text-brand-600 hover:underline">
              See everyone →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {top.items.slice(0, 6).map((w) => <WorkerCard key={w.id} worker={w} />)}
          </div>
        </section>
      )}

      {!user?.workerProfileId && (
        <section className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-brand-100 bg-brand-50 p-8 sm:flex-row">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Have a skill? Get hired.</h2>
            <p className="text-slate-600">Create a free profile, list your specialities and start getting jobs.</p>
          </div>
          <ButtonLink to={user ? '/profile/edit' : '/register?worker=1'}>Become a worker</ButtonLink>
        </section>
      )}
    </div>
  );
}
