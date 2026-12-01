import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Alert } from '../../components/common/Alert';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Field';
import { authApi } from '../../services/api';
import { AuthLayout } from './AuthLayout';

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [done, setDone] = useState('');
  const [error, setError] = useState(token ? '' : 'This reset link is missing its token.');
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      setDone((await authApi.resetPassword(token, password)).message);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Choose a new password">
      {done ? (
        <div className="space-y-4">
          <Alert type="success">{done}</Alert>
          <Link to="/login" className="block text-center text-brand-600 hover:underline">Go to log in</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Alert type="error">{error}</Alert>
          <Input label="New password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" loading={loading} disabled={!token} className="w-full">Update password</Button>
        </form>
      )}
    </AuthLayout>
  );
}
