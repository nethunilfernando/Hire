export function Stars({ value, count, size = 'text-sm' }: { value: number; count?: number; size?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 ${size}`}>
      <span className="text-amber-500" aria-hidden>
        {'★★★★★'.slice(0, Math.round(value))}
        <span className="text-slate-300">{'★★★★★'.slice(Math.round(value))}</span>
      </span>
      <span className="text-slate-600">
        {value ? value.toFixed(1) : 'New'}
        {count !== undefined && count > 0 && <span className="text-slate-400"> ({count})</span>}
      </span>
    </span>
  );
}

export function StarInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1 text-2xl" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          className={n <= value ? 'text-amber-500' : 'text-slate-300 hover:text-amber-300'}
          onClick={() => onChange(n)}
        >
          ★
        </button>
      ))}
    </div>
  );
}
