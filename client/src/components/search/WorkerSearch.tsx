import { useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { useAsync } from '../../hooks/useAsync';
import { useDebounce } from '../../hooks/useDebounce';
import { categoryApi, workerApi } from '../../services/api';
import { toCents } from '../../utils/format';
import { Alert } from '../common/Alert';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { Loader } from '../common/Loader';
import { WorkerCard } from '../profile/WorkerCard';
import { Filters, type FilterValues } from './Filters';

const KEYS: (keyof FilterValues)[] = ['q', 'category', 'speciality', 'location', 'minRate', 'maxRate', 'minRating', 'sort'];

/** Search + filter workers. Filters live in the URL so results can be shared and bookmarked. */
export function WorkerSearch({ categorySlug }: { categorySlug?: string }) {
  const [params, setParams] = useSearchParams();
  const values = useMemo(() => {
    const v = Object.fromEntries(KEYS.map((k) => [k, params.get(k) ?? ''])) as unknown as FilterValues;
    if (categorySlug) v.category = categorySlug;
    if (!v.sort) v.sort = 'rating';
    return v;
  }, [params, categorySlug]);
  const page = Number(params.get('page') ?? 1);
  const debounced = useDebounce(values, 350);

  const { data: categories } = useAsync(() => categoryApi.list(), []);
  const { data, error, loading } = useAsync(
    () =>
      workerApi.search({
        q: debounced.q,
        category: debounced.category,
        speciality: debounced.speciality,
        location: debounced.location,
        minRate: toCents(debounced.minRate) ?? undefined,
        maxRate: toCents(debounced.maxRate) ?? undefined,
        minRating: debounced.minRating ? Number(debounced.minRating) : undefined,
        sort: debounced.sort,
        page,
      }),
    [JSON.stringify(debounced), page],
  );

  function update(next: FilterValues) {
    const p = new URLSearchParams();
    for (const k of KEYS) if (next[k] && !(k === 'category' && categorySlug) && !(k === 'sort' && next[k] === 'rating')) p.set(k, next[k]);
    setParams(p, { replace: true });
  }

  function goTo(n: number) {
    const p = new URLSearchParams(params);
    p.set('page', String(n));
    setParams(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      <Filters values={values} onChange={update} categories={categories ?? []} lockCategory={!!categorySlug} />
      <section>
        <Alert type="error">{error}</Alert>
        {loading && !data ? (
          <Loader />
        ) : data && data.items.length === 0 ? (
          <EmptyState title="No workers match your search">Try removing some filters or searching for something broader.</EmptyState>
        ) : (
          data && (
            <>
              <p className="mb-4 text-sm text-slate-500">
                {data.total} worker{data.total === 1 ? '' : 's'} found
              </p>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {data.items.map((w) => (
                  <WorkerCard key={w.id} worker={w} />
                ))}
              </div>
              {totalPages > 1 && (
                <div className="mt-6 flex items-center justify-center gap-3">
                  <Button variant="secondary" disabled={page <= 1} onClick={() => goTo(page - 1)}>
                    Previous
                  </Button>
                  <span className="text-sm text-slate-500">
                    Page {page} of {totalPages}
                  </span>
                  <Button variant="secondary" disabled={page >= totalPages} onClick={() => goTo(page + 1)}>
                    Next
                  </Button>
                </div>
              )}
            </>
          )
        )}
      </section>
    </div>
  );
}
