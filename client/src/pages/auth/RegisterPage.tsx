import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { Alert } from '../../components/common/Alert';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Field';
import { useAuth } from '../../hooks/useAuth';
import { AuthLayout } from './AuthLayout';

export function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [goal, setGoal] = useState<'hire' | 'work'>(params.get('worker') ? 'work' : 'hire');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Already logged in when the page opened (not mid-submit): skip the form.
  if (user && !loading) return <Navigate to="/dashboard" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await register(form.name, form.email, form.password);
      navigate(goal === 'work' ? '/profile/edit?welcome=1' : '/search', { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  const option = (value: 'hire' | 'work', title: string, text: string) => (
    <button
      type="button"
      onClick={() => setGoal(value)}
      className={`rounded-xl border-2 p-4 text-left transition ${goal === value ? 'border-brand-600 bg-brand-50' : 'border-slate-200 hover:border-slate-300'}`}
    >
      <p className="font-semibold">{title}</p>
      <p className="text-xs text-slate-500">{text}</p>
    </button>
  );

  return (
    <AuthLayout title="Create your account" subtitle={<>Already have one? <Link to="/login" className="text-brand-600 hover:underline">Log in</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {option('hire', 'I want to hire', 'Find people for my jobs')}
          {option('work', 'I want to work', 'Offer my skills and get paid')}
        </div>
        <Alert type="error">{error}</Alert>
        <Input label="Full name" required minLength={2} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Input label="Email" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Input label="Password" type="password" required minLength={8} autoComplete="new-password" hint="At least 8 characters" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <Button type="submit" loading={loading} className="w-full">Create account</Button>
        <p className="text-center text-xs text-slate-400">You can hire and work with the same account.</p>
      </form>
    </AuthLayout>
  );
}
