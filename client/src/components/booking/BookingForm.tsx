import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { usePaymentConfig } from '../../hooks/usePaymentConfig';
import { bookingApi } from '../../services/api';
import { toCents } from '../../utils/format';
import { Alert } from '../common/Alert';
import { Button } from '../common/Button';
import { Input, TextArea } from '../common/Field';

export function BookingForm({ workerId, workerName }: { workerId: string; workerName: string }) {
  const navigate = useNavigate();
  const { currency } = usePaymentConfig();
  const [form, setForm] = useState({ title: '', description: '', price: '', date: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const agreedPrice = toCents(form.price);
    if (!agreedPrice) return setError('Please enter a price');
    setSaving(true);
    setError('');
    try {
      const booking = await bookingApi.create({
        workerId,
        title: form.title,
        description: form.description,
        agreedPrice,
        scheduledDate: form.date || null,
      });
      navigate(`/bookings/${booking.id}`);
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  const update = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-slate-500">
        Describe the job for {workerName}. You'll pay once they accept. The money is held safely until the job is done.
      </p>
      <Alert type="error">{error}</Alert>
      <Input label="Job title" required minLength={3} value={form.title} onChange={update('title')} placeholder="e.g. Fix leaking kitchen tap" />
      <TextArea label="Details" required minLength={10} value={form.description} onChange={update('description')} placeholder="What needs doing, where, any materials…" />
      <div className="grid grid-cols-2 gap-3">
        <Input label={`Agreed price (${currency.toUpperCase()})`} type="number" required min={1} step="0.01" value={form.price} onChange={update('price')} />
        <Input label="Preferred date" type="date" value={form.date} onChange={update('date')} min={new Date().toISOString().slice(0, 10)} />
      </div>
      <Button type="submit" loading={saving} className="w-full">
        Send booking request
      </Button>
    </form>
  );
}
