import { Link } from 'react-router';
import type { Category } from '../../types';

export function CategoryCard({ category }: { category: Category }) {
  return (
    <Link
      to={`/categories/${category.slug}`}
      className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md"
    >
      <div className="text-3xl">{category.icon ?? '🧰'}</div>
      <h3 className="mt-3 font-semibold text-slate-900 group-hover:text-brand-700">{category.name}</h3>
      {category.description && <p className="mt-1 line-clamp-2 text-sm text-slate-500">{category.description}</p>}
      <p className="mt-3 text-xs font-medium text-slate-400">
        {category._count.workers} worker{category._count.workers === 1 ? '' : 's'}
      </p>
    </Link>
  );
}
