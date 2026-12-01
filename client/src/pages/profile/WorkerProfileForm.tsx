import { useEffect, useState, type FormEvent } from 'react';
import { Alert } from '../../components/common/Alert';
import { Button } from '../../components/common/Button';
import { Input, Select, TextArea } from '../../components/common/Field';
import { useAuth } from '../../hooks/useAuth';
import { usePaymentConfig } from '../../hooks/usePaymentConfig';
import type { Category, WorkerProfile } from '../../types';
import { workerApi } from '../../services/api';
import { toCents } from '../../utils/format';

const centsToInput = (c: number | null | undefined) => (c == null ? '' : String(c / 100));

export function WorkerProfileForm({
  profile,
  categories,
  onSaved,
}: {
  profile: WorkerProfile | null;
  categories: Category[];
  onSaved: (p: WorkerProfile) => void;
}) {
  const { user, setUser } = useAuth();
  const { currency } = usePaymentConfig();
  const [form, setForm] = useState({
    headline: '',
    bio: '',
    categoryId: '',
    specialityIds: [] as string[],
    skills: '',
    hourlyRate: '',
    fixedRateFrom: '',
    experienceYears: '0',
    location: user?.location ?? '',
    availability: '',
    isAvailable: true,
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setForm({
      headline: profile.headline,
      bio: profile.bio,
      categoryId: profile.categoryId,
      specialityIds: profile.specialities.map((s) => s.id),
      skills: profile.skills.join(', '),
      hourlyRate: centsToInput(profile.hourlyRate),
      fixedRateFrom: centsToInput(profile.fixedRateFrom),
      experienceYears: String(profile.experienceYears),
      location: profile.location,
      availability: profile.availability ?? '',
      isAvailable: profile.isAvailable,
    });
  }, [profile]);

  const specialities = categories.find((c) => c.id === form.categoryId)?.specialities ?? [];

  function toggleSpeciality(id: string) {
    setForm((f) => ({
      ...f,
      specialityIds: f.specialityIds.includes(id) ? f.specialityIds.filter((s) => s !== id) : [...f.specialityIds, id],
    }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const saved = await workerApi.saveMyProfile({
        headline: form.headline,
        bio: form.bio,
        categoryId: form.categoryId,
        specialityIds: form.specialityIds,
        skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
        hourlyRate: form.hourlyRate ? toCents(form.hourlyRate) : null,
        fixedRateFrom: form.fixedRateFrom ? toCents(form.fixedRateFrom) : null,
        experienceYears: Number(form.experienceYears) || 0,
        location: form.location,
        availability: form.availability || null,
        isAvailable: form.isAvailable,
      });
      if (user && !user.workerProfileId) setUser({ ...user, workerProfileId: saved.id });
      setSuccess(profile ? 'Profile saved.' : 'Your worker profile is live! Clients can now find you.');
      onSaved(saved);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  return (
    <form onSubmit={submit} className="space-y-5">
      <Alert type="error">{error}</Alert>
      <Alert type="success">{success}</Alert>
      <Input label="Headline" required minLength={5} maxLength={120} value={form.headline} onChange={set('headline')} placeholder="e.g. Licensed electrician with 10 years of experience" />
      <TextArea label="About you" required minLength={20} rows={5} value={form.bio} onChange={set('bio')} placeholder="Describe your experience, the work you do and what makes you great to hire." hint="At least 20 characters" />
      <Select
        label="Category"
        required
        value={form.categoryId}
        onChange={(e) => setForm({ ...form, categoryId: e.target.value, specialityIds: [] })}
      >
        <option value="">Choose a category…</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.icon} {c.name}
          </option>
        ))}
      </Select>
      {specialities.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-700">Specialities</legend>
          <div className="flex flex-wrap gap-2">
            {specialities.map((s) => {
              const on = form.specialityIds.includes(s.id);
              return (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => toggleSpeciality(s.id)}
                  className={`rounded-full border px-3 py-1 text-sm transition ${on ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-brand-300'}`}
                >
                  {on ? '✓ ' : ''}
                  {s.name}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
      <Input label="Other skills" value={form.skills} onChange={set('skills')} placeholder="Comma separated, e.g. React, Logo design, Tiling" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Input label={`Hourly rate (${currency.toUpperCase()})`} type="number" min={0} step="0.01" value={form.hourlyRate} onChange={set('hourlyRate')} />
        <Input label={`Fixed jobs from (${currency.toUpperCase()})`} type="number" min={0} step="0.01" value={form.fixedRateFrom} onChange={set('fixedRateFrom')} />
        <Input label="Years of experience" type="number" min={0} max={80} value={form.experienceYears} onChange={set('experienceYears')} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Location" required value={form.location} onChange={set('location')} placeholder="City, or Remote" />
        <Input label="Availability" value={form.availability} onChange={set('availability')} placeholder="e.g. Weekdays after 5pm" />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.isAvailable} onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })} className="h-4 w-4 accent-brand-600" />
        I'm available for new jobs
      </label>
      <Button type="submit" loading={saving}>
        {profile ? 'Save profile' : 'Create worker profile'}
      </Button>
    </form>
  );
}
