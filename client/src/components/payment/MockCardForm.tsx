import { useState, type FormEvent } from 'react';
import { Button } from '../common/Button';
import { Input } from '../common/Field';

/** Test-mode card form shown when the server uses the mock payment provider. No real card is charged. */
export function MockCardForm({ amountLabel, onPay }: { amountLabel: string; onPay: () => Promise<void> }) {
  const [paying, setPaying] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setPaying(true);
    try {
      await onPay();
    } finally {
      setPaying(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
        Test mode: no real payment is taken. Add a Stripe key on the server to accept real cards.
      </p>
      <Input label="Card number" defaultValue="4242 4242 4242 4242" required />
      <div className="grid grid-cols-2 gap-3">
        <Input label="Expiry" defaultValue="12/34" required />
        <Input label="CVC" defaultValue="123" required />
      </div>
      <Button type="submit" loading={paying} className="w-full">
        Pay {amountLabel}
      </Button>
    </form>
  );
}
