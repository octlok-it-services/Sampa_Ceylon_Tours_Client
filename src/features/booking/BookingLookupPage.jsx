import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { BookingDetail } from './components/BookingDetail.jsx';

export default function BookingLookupPage() {
  const { reference } = useParams();
  const [autoRefresh, setAutoRefresh] = useState(true);

  if (!reference) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-4">
        <h1 className="text-3xl font-display text-forest-700 mb-3">Track Your Booking</h1>
        <p className="text-charcoal-500 mb-6">Enter your booking reference (looks like SLG-20261126-XXXX) below, or use the link from your confirmation email.</p>
        <LookupForm />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-10 px-4">
      <Link to="/" className="text-sm text-charcoal-400 hover:text-forest-700">← Home</Link>
      <div className="mt-4 mb-8 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-display text-forest-700">Booking Status</h1>
          <p className="text-sm text-charcoal-500 mt-1">Auto-refreshes every 30 seconds</p>
        </div>
        <label className="flex items-center gap-2 text-sm text-charcoal-500">
          <input
            type="checkbox"
            checked={autoRefresh}
            onChange={(e) => setAutoRefresh(e.target.checked)}
            className="w-4 h-4"
          />
          Auto-refresh
        </label>
      </div>
      <BookingDetail reference={reference} />
    </div>
  );
}

function LookupForm() {
  const [value, setValue] = useState('');
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const ref = value.trim().toUpperCase();
        if (ref) window.location.href = '/booking/' + ref;
      }}
      className="flex gap-3"
    >
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="SLG-20261126-ABCD"
        className="input-base flex-1 font-mono"
      />
      <button type="submit" className="btn-primary">Track</button>
    </form>
  );
}
