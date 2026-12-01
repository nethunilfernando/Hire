import { Link, useParams } from 'react-router';
import { Alert } from '../../components/common/Alert';
import { Loader } from '../../components/common/Loader';
import { WorkerSearch } from '../../components/search/WorkerSearch';
import { useAsync } from '../../hooks/useAsync';
import { categoryApi } from '../../services/api';

export function CategoryPage() {
  const { slug = '' } = useParams();
  const { data: category, error, loading } = useAsync(() => categoryApi.get(slug), [slug]);

  if (loading) return <Loader />;
  if (error || !category) return <Alert type="error">{error ?? 'Category not found'}</Alert>;

  return (
    <>
      <nav className="mb-2 text-sm text-slate-500">
        <Link to="/categories" className="hover:underline">Categories</Link> / {category.name}
      </nav>
      <div className="mb-6 flex items-center gap-4">
        <span className="text-5xl">{category.icon}</span>
        <div>
          <h1 className="text-2xl font-bold">{category.name}</h1>
          <p className="text-slate-500">{category.description}</p>
        </div>
      </div>
      <WorkerSearch categorySlug={slug} />
    </>
  );
}
