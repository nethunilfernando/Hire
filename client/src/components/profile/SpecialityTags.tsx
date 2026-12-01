export function SpecialityTags({ items, max }: { items: { id?: string; name: string }[]; max?: number }) {
  const shown = max ? items.slice(0, max) : items;
  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((s) => (
        <span key={s.id ?? s.name} className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
          {s.name}
        </span>
      ))}
      {max && items.length > max && <span className="text-xs text-slate-400">+{items.length - max} more</span>}
    </div>
  );
}
