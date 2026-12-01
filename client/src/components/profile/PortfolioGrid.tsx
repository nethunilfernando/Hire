import type { PortfolioItem } from '../../types';

export function PortfolioGrid({ items, onDelete }: { items: PortfolioItem[]; onDelete?: (id: string) => void }) {
  if (!items.length) return <p className="text-sm text-slate-500">No portfolio items yet.</p>;
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {items.map((item) => (
        <figure key={item.id} className="group relative overflow-hidden rounded-lg border border-slate-200 bg-white">
          <a href={item.imageUrl} target="_blank" rel="noreferrer">
            <img src={item.imageUrl} alt={item.title} className="aspect-[4/3] w-full object-cover" loading="lazy" />
          </a>
          <figcaption className="p-2 text-sm">
            <p className="font-medium">{item.title}</p>
            {item.description && <p className="text-xs text-slate-500">{item.description}</p>}
          </figcaption>
          {onDelete && (
            <button
              onClick={() => onDelete(item.id)}
              className="absolute right-2 top-2 rounded-md bg-white/90 px-2 py-1 text-xs text-red-600 shadow hover:bg-white"
            >
              Delete
            </button>
          )}
        </figure>
      ))}
    </div>
  );
}
