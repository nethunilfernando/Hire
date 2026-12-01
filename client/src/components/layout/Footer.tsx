import { Link } from 'react-router';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500">
        <p>© {new Date().getFullYear()} Hire. Find the right person for the job.</p>
        <nav className="flex gap-4">
          <Link to="/categories" className="hover:text-slate-800">Categories</Link>
          <Link to="/search" className="hover:text-slate-800">Find workers</Link>
          <Link to="/profile/edit" className="hover:text-slate-800">Become a worker</Link>
        </nav>
      </div>
    </footer>
  );
}
