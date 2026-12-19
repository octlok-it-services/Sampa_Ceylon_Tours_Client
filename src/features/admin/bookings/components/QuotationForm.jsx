import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../../config/api.js';
import { Button } from '../../../../components/ui/Button.jsx';
import { Input } from '../../../../components/ui/Input.jsx';

export function QuotationForm({ bookingId, onCreated }) {
  const [totalLkr, setTotalLkr] = useState('');
  const [currencyCode, setCurrencyCode] = useState('USD');
  const [message, setMessage] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const currenciesQ = useQuery({
    queryKey: ['currencies', 'admin'],
    queryFn: async () => (await api.get('/admin/currencies')).data.data,
  });
  const currencies = currenciesQ.data || [];

  async function submit(e) {
    e.preventDefault();
    setError('');
    const amount = parseFloat(totalLkr);
    if (!amount || amount <= 0) {
      setError('Enter a valid total price.');
      return;
    }
    setSubmitting(true);
    try {
      const r = await api.post('/admin/bookings/' + bookingId + '/quotations', {
        totalLkr: amount,
        currencyCode,
        message: message || undefined,
        validUntil: validUntil || undefined,
      });
      setTotalLkr('');
      setMessage('');
      setValidUntil('');
      if (onCreated) onCreated(r.data.data);
    } catch (err) {
      const msg = (err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Failed to send quotation';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="bg-white rounded-2xl border border-cream-200 p-6 space-y-4">
      <div>
        <h3 className="text-lg font-display text-forest-700">Send Quotation</h3>
        <p className="text-sm text-charcoal-500 mt-1">Your customer will receive the amount on WhatsApp with a link to accept or decline (email as backup).</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label="Total (LKR) *"
          type="number"
          min="1"
          step="0.01"
          value={totalLkr}
          onChange={(e) => setTotalLkr(e.target.value)}
          placeholder="75000"
          required
        />
        <div>
          <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Display currency</label>
          <select value={currencyCode} onChange={(e) => setCurrencyCode(e.target.value)} className="input-base">
            {currencies.length === 0 && <option value="USD">USD</option>}
            {currencies.map((c) => (
              <option key={c.code} value={c.code}>{c.code}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Message to customer (optional)</label>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={3}
          placeholder="What's included, any notes, greeting…"
          className="input-base resize-y"
        />
      </div>

      <Input
        label="Valid until (optional)"
        type="date"
        value={validUntil}
        onChange={(e) => setValidUntil(e.target.value)}
      />

      {error && <div className="text-sm text-red-600">{error}</div>}

      <Button type="submit" loading={submitting} className="w-full">
        Send Quotation
      </Button>
    </form>
  );
}
