import { Alert } from '../../components/common/Alert';
import { PageTitle } from '../../components/common/Card';
import { Loader } from '../../components/common/Loader';
import { CategoryCard } from '../../components/jobs/CategoryCard';
import { useAsync } from '../../hooks/useAsync';
import { categoryApi } from '../../services/api';

export function CategoriesPage() {
  const { data, error, loading } = useAsync(() => categoryApi.list(), []);
  return (
    <>
      <PageTitle title="Job categories" subtitle="Pick a category to see the people who do that kind of work." />
      <Alert type="error">{error}</Alert>
      {loading ? (
        <Loader />
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {data?.map((c) => <CategoryCard key={c.id} category={c} />)}
        </div>
      )}
    </>
  );
}
