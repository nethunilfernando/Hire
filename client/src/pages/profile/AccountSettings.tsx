import { useState, type FormEvent } from 'react';
import { Alert } from '../../components/common/Alert';
import { Avatar } from '../../components/common/Avatar';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Field';
import { useAuth } from '../../hooks/useAuth';
import { authApi, userApi } from '../../services/api';

export function AccountSettings() {
  const { user, setUser, applySession } = useAuth();
  const [form, setForm] = useState({ name: user?.name ?? '', phone: user?.phone ?? '', location: user?.location ?? '' });
  const [passwords, setPasswords] = useState({ current: '', next: '' });
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  async function run(action: () => Promise<void>, success: string) {
    setSaving(true);
    setMsg(null);
    try {
      await action();
      setMsg({ type: 'success', text: success });
    } catch (err) {
      setMsg({ type: 'error', text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  }

  const saveDetails = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      setUser(await userApi.updateMe({ name: form.name, phone: form.phone || null, location: form.location || null }));
    }, 'Details saved.');
  };

  const changePassword = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      applySession(await authApi.changePassword(passwords.current, passwords.next));
      setPasswords({ current: '', next: '' });
    }, 'Password changed. Other devices have been logged out.');
  };

  const uploadAvatar = (file: File | undefined) => {
    if (file) void run(async () => setUser(await userApi.uploadAvatar(file)), 'Photo updated.');
  };

  return (
    <div className="space-y-8">
      {msg && <Alert type={msg.type}>{msg.text}</Alert>}
      <div className="flex items-center gap-4">
        <Avatar name={user.name} src={user.avatarUrl} size="lg" />
        <label className="cursor-pointer rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50">
          Change photo
          <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadAvatar(e.target.files?.[0])} />
        </label>
      </div>
      <form onSubmit={saveDetails} className="space-y-4">
        <h3 className="font-semibold">Your details</h3>
        <Input label="Full name" required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Input label="Email" value={user.email} disabled />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
        </div>
        <Button type="submit" loading={saving}>Save details</Button>
      </form>
      <form onSubmit={changePassword} className="space-y-4 border-t border-slate-200 pt-6">
        <h3 className="font-semibold">Change password</h3>
        <Input label="Current password" type="password" required autoComplete="current-password" value={passwords.current} onChange={(e) => setPasswords({ ...passwords, current: e.target.value })} />
        <Input label="New password" type="password" required minLength={8} autoComplete="new-password" value={passwords.next} onChange={(e) => setPasswords({ ...passwords, next: e.target.value })} />
        <Button type="submit" variant="secondary" loading={saving}>Change password</Button>
      </form>
    </div>
  );
}
