import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';

export function SearchBar({ initial = '', large = false }: { initial?: string; large?: boolean }) {
  const [q, setQ] = useState(initial);
  const navigate = useNavigate();

  function submit(e: FormEvent) {
    e.preventDefault();
    navigate(`/search${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
  }

  return (
    <form onSubmit={submit} className={`flex w-full gap-2 ${large ? 'max-w-2xl' : ''}`}>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="What do you need help with? e.g. plumber, web developer, tutor"
        aria-label="Search"
        className={`flex-1 rounded-xl border border-slate-300 bg-white px-4 text-slate-800 outline-none placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 ${large ? 'py-4 text-base shadow-sm' : 'py-2 text-sm'}`}
      />
      <button className={`rounded-xl bg-brand-600 font-medium text-white hover:bg-brand-700 ${large ? 'px-6' : 'px-4 text-sm'}`}>
        Search
      </button>
    </form>
  );
}
