import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatDuration } from '../../../utils/format.js';
import { useAuth } from '../../auth/hooks/useAuth.js';
import { api } from '../../../config/api.js';

export function TourPriceCard({ tour }) {
  const { user, isCustomer } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState('');
  const [travelers, setTravelers] = useState(2);
  const [vehicle, setVehicle] = useState('Any');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isCustomer && localStorage.getItem('sltg.pendingTour') === tour.slug) {
      localStorage.removeItem('sltg.pendingTour');
      setOpen(true);
    }
  }, [isCustomer, tour.slug]);

  function startApply() {
    if (!isCustomer) {
      localStorage.setItem('sltg.pendingTour', tour.slug);
      navigate('/account/register');
      return;
    }
    setOpen(true);
  }

  async function submitApply(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/account/tour-apply', {
        tourSlug: tour.slug,
        preferredDate: date || null,
        travelers: Number(travelers) || 1,
        vehicle: vehicle,
        note: note,
      });
      navigate('/my-account');
    } catch (err) {
      setError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Could not send your request. Please try again.');
      setBusy(false);
    }
  }

  const inputCls = 'w-full rounded-lg border border-cream-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-forest-500';

  return (
    <div className="sticky top-24 bg-white rounded-2xl border border-cream-200 shadow-lg p-6">
      <div className="text-sm text-charcoal-400 mb-1">Estimated price</div>
      <div className="text-3xl font-display text-forest-700 mb-1">
        {'$' + Number(tour.estimatedPriceLkr).toLocaleString()}
      </div>
      <div className="text-xs text-charcoal-400 mb-4">
        per person · final quotation confirmed by Sampa
      </div>
      <div className="space-y-2 text-sm mb-6">
        <div className="flex justify-between">
          <span className="text-charcoal-400">Duration</span>
          <span className="font-medium text-forest-700">{formatDuration(tour.durationDays)}</span>
        </div>
        {tour.startingLocation && (
          <div className="flex justify-between">
            <span className="text-charcoal-400">Starts in</span>
            <span className="font-medium text-forest-700">{tour.startingLocation}</span>
          </div>
        )}
        {tour.difficulty && (
          <div className="flex justify-between">
            <span className="text-charcoal-400">Difficulty</span>
            <span className="font-medium text-forest-700">{tour.difficulty}</span>
          </div>
        )}
        {tour.maxTravelers && (
          <div className="flex justify-between">
            <span className="text-charcoal-400">Max group</span>
            <span className="font-medium text-forest-700">{tour.maxTravelers} travelers</span>
          </div>
        )}
      </div>

      {!open ? (
        <>
          <button type="button" onClick={startApply} className="btn-primary w-full">
            Request This Tour
          </button>
          <p className="text-xs text-charcoal-400 text-center mt-3 leading-relaxed">
            {isCustomer
              ? 'No commitment — you will receive a final quotation before anything is confirmed.'
              : 'Sign in or create a free account to request this tour.'}
          </p>
        </>
      ) : (
        <form onSubmit={submitApply} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-charcoal-500 mb-1">Preferred date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal-500 mb-1">Travelers</label>
            <input type="number" min="1" max={tour.maxTravelers || 30} value={travelers}
              onChange={(e) => setTravelers(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal-500 mb-1">Vehicle</label>
            <select value={vehicle} onChange={(e) => setVehicle(e.target.value)} className={inputCls}>
              <option>Any</option>
              <option>Tuk-tuk</option>
              <option>Car</option>
              <option>Van</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-charcoal-500 mb-1">Note for Sampa (optional)</label>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows="2"
              placeholder="Hotel name, pickup time, special requests..."
              className={inputCls} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
            {busy ? 'Sending...' : 'Send Request'}
          </button>
          <p className="text-xs text-charcoal-400 text-center leading-relaxed">
            No payment now — Sampa will send your final quotation.
          </p>
        </form>
      )}
    </div>
  );
}
