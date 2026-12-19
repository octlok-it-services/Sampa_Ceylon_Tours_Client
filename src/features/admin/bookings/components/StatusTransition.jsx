import { useState } from 'react';
import { api } from '../../../../config/api.js';
import { Button } from '../../../../components/ui/Button.jsx';

const ALLOWED = {
  new_request: ['under_review', 'quotation_sent', 'cancelled', 'rejected'],
  under_review: ['quotation_sent', 'cancelled', 'rejected'],
  quotation_sent: ['awaiting_customer_approval', 'confirmed', 'cancelled', 'rejected'],
  awaiting_customer_approval: ['confirmed', 'cancelled', 'rejected'],
  confirmed: ['payment_pending', 'partially_paid', 'fully_paid', 'cancelled'],
  payment_pending: ['partially_paid', 'fully_paid', 'cancelled'],
  partially_paid: ['fully_paid', 'cancelled'],
  fully_paid: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
  rejected: [],
};

const LABELS = {
  new_request: 'New Request',
  under_review: 'Under Review',
  quotation_sent: 'Quotation Sent',
  awaiting_customer_approval: 'Awaiting Customer Approval',
  confirmed: 'Confirmed',
  payment_pending: 'Payment Pending',
  partially_paid: 'Partially Paid',
  fully_paid: 'Fully Paid',
  completed: 'Completed',
  cancelled: 'Cancelled',
  rejected: 'Rejected',
};

export function StatusTransition({ bookingId, currentStatus, onUpdated }) {
  const allowed = ALLOWED[currentStatus] || [];
  const [next, setNext] = useState('');
  const [note, setNote] = useState('');
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');

  if (allowed.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-cream-200 p-6">
        <h3 className="text-lg font-display text-forest-700 mb-2">Status</h3>
        <p className="text-sm text-charcoal-500">This booking is in a terminal state ({LABELS[currentStatus]}).</p>
      </div>
    );
  }

  async function submit(e) {
    e.preventDefault();
    if (!next) return;
    setError('');
    setWorking(true);
    try {
      const r = await api.patch('/admin/bookings/' + bookingId + '/status', {
        status: next,
        note: note || undefined,
      });
      setNext('');
      setNote('');
      if (onUpdated) onUpdated(r.data.data);
    } catch (err) {
      const msg = (err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Failed to change status';
      setError(msg);
    } finally {
      setWorking(false);
    }
  }

  return (
    <form onSubmit={submit} className="bg-white rounded-2xl border border-cream-200 p-6 space-y-3">
      <div>
        <h3 className="text-lg font-display text-forest-700">Change Status</h3>
        <p className="text-sm text-charcoal-500 mt-1">Current: <strong>{LABELS[currentStatus]}</strong></p>
      </div>

      <select value={next} onChange={(e) => setNext(e.target.value)} className="input-base">
        <option value="">Select new status…</option>
        {allowed.map((s) => <option key={s} value={s}>{LABELS[s] || s}</option>)}
      </select>

      <input
        type="text"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Optional note for the log…"
        className="input-base"
      />

      {error && <div className="text-sm text-red-600">{error}</div>}

      <Button type="submit" loading={working} disabled={!next} className="w-full">
        Update Status
      </Button>
    </form>
  );
}
