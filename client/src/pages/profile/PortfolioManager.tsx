import { useState, type FormEvent } from 'react';
import { Alert } from '../../components/common/Alert';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Field';
import { PortfolioGrid } from '../../components/profile/PortfolioGrid';
import { workerApi } from '../../services/api';
import type { PortfolioItem } from '../../types';

export function PortfolioManager({ items, onChange }: { items: PortfolioItem[]; onChange: (items: PortfolioItem[]) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [inputKey, setInputKey] = useState(0);

  async function upload(e: FormEvent) {
    e.preventDefault();
    if (!file) return setError('Please choose an image');
    setSaving(true);
    setError('');
    try {
      const item = await workerApi.addPortfolio(file, title, description);
      onChange([item, ...items]);
      setFile(null);
      setTitle('');
      setDescription('');
      setInputKey((k) => k + 1);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm('Delete this portfolio item?')) return;
    await workerApi.deletePortfolio(id);
    onChange(items.filter((i) => i.id !== id));
  }

  return (
    <div className="space-y-6">
      <form onSubmit={upload} className="space-y-3 rounded-xl border border-dashed border-slate-300 p-4">
        <p className="font-medium">Add work to your portfolio</p>
        <Alert type="error">{error}</Alert>
        <input
          key={inputKey}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="block text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-brand-700"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Title" required minLength={2} value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input label="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <Button type="submit" loading={saving}>Upload</Button>
      </form>
      <PortfolioGrid items={items} onDelete={remove} />
    </div>
  );
}
