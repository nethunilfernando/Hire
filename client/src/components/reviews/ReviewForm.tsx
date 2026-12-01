import { useState, type FormEvent } from 'react';
import { bookingApi } from '../../services/api';
import { Alert } from '../common/Alert';
import { Button } from '../common/Button';
import { TextArea } from '../common/Field';
import { StarInput } from '../common/Stars';

export function ReviewForm({ bookingId, targetName, onDone }: { bookingId: string; targetName: string; onDone: () => void }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await bookingApi.review(bookingId, rating, comment);
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <p className="font-medium">How was working with {targetName}?</p>
      <Alert type="error">{error}</Alert>
      <StarInput value={rating} onChange={setRating} />
      <TextArea value={comment} onChange={(e) => setComment(e.target.value)} required minLength={3} placeholder="Share your experience" />
      <Button type="submit" loading={saving}>
        Submit review
      </Button>
    </form>
  );
}
