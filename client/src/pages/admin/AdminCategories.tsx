import { useState, type FormEvent } from 'react';
import { Alert } from '../../components/common/Alert';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Field';
import { Loader } from '../../components/common/Loader';
import { useAsync } from '../../hooks/useAsync';
import { categoryApi } from '../../services/api';

export function AdminCategories() {
  const { data, reload } = useAsync(() => categoryApi.list(), []);
  const [form, setForm] = useState({ name: '', icon: '', description: '' });
  const [newSpeciality, setNewSpeciality] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  async function run(action: () => Promise<unknown>) {
    setError('');
    try {
      await action();
      await reload();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function create(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      await categoryApi.create(form);
      setForm({ name: '', icon: '', description: '' });
    });
  }

  if (!data) return <Loader />;

  return (
    <div className="space-y-6">
      <Alert type="error">{error}</Alert>
      <Card>
        <form onSubmit={create} className="grid items-end gap-3 sm:grid-cols-[80px_1fr_2fr_auto]">
          <Input label="Icon" placeholder="🧰" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} />
          <Input label="New category" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <Button type="submit">Add</Button>
        </form>
      </Card>
      {data.map((c) => (
        <Card key={c.id} className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-semibold">{c.icon} {c.name}</p>
              <p className="text-xs text-slate-500">{c._count.workers} workers · /{c.slug}</p>
            </div>
            <Button variant="ghost" className="text-red-600" onClick={() => confirm(`Delete ${c.name}?`) && run(() => categoryApi.remove(c.id))}>
              Delete
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {c.specialities.map((s) => (
              <span key={s.id} className="inline-flex items-center gap-1 rounded-full bg-slate-100 py-0.5 pl-3 pr-1 text-sm">
                {s.name}
                <button
                  aria-label={`Remove ${s.name}`}
                  className="rounded-full px-1.5 text-slate-400 hover:bg-slate-200 hover:text-red-600"
                  onClick={() => run(() => categoryApi.removeSpeciality(c.id, s.id))}
                >
                  ×
                </button>
              </span>
            ))}
            <form
              className="flex gap-1"
              onSubmit={(e) => {
                e.preventDefault();
                const name = newSpeciality[c.id]?.trim();
                if (name) void run(async () => {
                  await categoryApi.addSpeciality(c.id, name);
                  setNewSpeciality({ ...newSpeciality, [c.id]: '' });
                });
              }}
            >
              <input
                placeholder="+ speciality"
                value={newSpeciality[c.id] ?? ''}
                onChange={(e) => setNewSpeciality({ ...newSpeciality, [c.id]: e.target.value })}
                className="w-32 rounded-full border border-dashed border-slate-300 px-3 py-0.5 text-sm outline-none focus:border-brand-500"
              />
            </form>
          </div>
        </Card>
      ))}
    </div>
  );
}
