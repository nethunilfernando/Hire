import { ButtonLink } from '../components/common/Button';

export function NotFoundPage() {
  return (
    <div className="py-24 text-center">
      <p className="text-6xl font-extrabold text-brand-600">404</p>
      <h1 className="mt-4 text-2xl font-bold">Page not found</h1>
      <p className="mt-2 text-slate-500">The page you're looking for doesn't exist.</p>
      <ButtonLink to="/" className="mt-6">Go home</ButtonLink>
    </div>
  );
}
