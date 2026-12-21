// Sampa Ceylon Tours tourist account — admin message shown in the tourist's account.
import { useEffect, useState } from 'react';
import { api } from '../../../../config/api.js';

export function CustomerNotePanel({ booking, onUpdated }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(function () {
    setNote(booking.customerNote || '');
  }, [booking.id, booking.customerNote]);

  async function save() {
    setBusy(true);
    setSaved(false);
    try {
      await api.patch('/admin/bookings/' + booking.id + '/customer-note', { note: note.trim() ? note : null });
      setSaved(true);
      if (onUpdated) onUpdated();
    } catch (err) {
      alert('Could not save the message. Try again.');
    } finally {
      setBusy(false);
    }
  }

  const phoneDigits = booking.customerPhone ? String(booking.customerPhone).replace(/[^0-9]/g, '') : '';

  return (
    <div className="bg-white rounded-2xl border border-cream-200 p-5">
      <h3 className="text-lg font-display text-forest-700 mb-1">Message to customer</h3>
      <p className="text-xs text-charcoal-400 mb-3">Shown in the tourist's account under this trip.</p>
      <textarea
        value={note}
        onChange={function (e) { setNote(e.target.value); }}
        rows={3}
        placeholder="e.g. Your quotation is ready — have a look and tell me what you think!"
        className="input-base w-full"
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button onClick={save} disabled={busy} className="btn-primary disabled:opacity-60">{busy ? 'Saving…' : 'Save message'}</button>
        {saved && <span className="text-sm text-forest-700">Saved ✓</span>}
        {phoneDigits && (
          <a
            href={'https://wa.me/' + phoneDigits + '?text=' + encodeURIComponent('Hi ' + (booking.customerName || 'there') + ', Sampa here about your trip ' + booking.reference)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-forest-700 hover:underline"
          >
            WhatsApp {booking.customerName || 'customer'}
          </a>
        )}
      </div>
    </div>
  );
}
