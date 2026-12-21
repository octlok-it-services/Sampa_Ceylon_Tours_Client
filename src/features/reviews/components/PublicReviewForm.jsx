import { useState } from 'react';
import { api } from '../../../config/api.js';

export function PublicReviewForm() {
  const [name, setName] = useState('');
  const [country, setCountry] = useState('');
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) { setError('Please tell us your name.'); return; }
    if (text.trim().length < 5) { setError('Please write a few words about your trip.'); return; }
    setBusy(true);
    try {
      await api.post('/public/reviews', {
        customerName: name.trim(),
        customerCountry: country.trim() || null,
        rating,
        reviewText: text.trim(),
      });
      setDone(true);
    } catch (err) {
      setError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Something went wrong — please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="write-review" className="py-20 px-4 bg-cream-100">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <p className="text-earth-600 uppercase tracking-widest text-xs mb-3">Your Experience</p>
          <h2 className="text-4xl md:text-5xl font-display text-forest-700">Travelled with Sampa Ceylon Tours?</h2>
          <p className="text-charcoal-500 mt-4 leading-relaxed">
            Share your story — it helps the next traveller, and it means the world to your guide.
            Your review appears on this page after a quick check by Sampa.
          </p>
        </div>
        {done ? (
          <div className="bg-white rounded-2xl shadow-sm p-10 text-center">
            <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-earth-400 text-white flex items-center justify-center text-2xl">✓</div>
            <h3 className="font-display text-2xl text-forest-700 mb-2">Thank you, {name.split(' ')[0]}!</h3>
            <p className="text-charcoal-500">Your review was received. Sampa will read it and publish it shortly.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="bg-white rounded-2xl shadow-sm p-8 space-y-5">
            <div>
              <label className="block text-sm font-medium text-forest-700 mb-2">Your rating</label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    aria-label={n + ' stars'}
                    className={'text-3xl leading-none transition ' + (n <= rating ? 'text-earth-500' : 'text-cream-300')}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-forest-700 mb-2">Your name *</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className="input-base" placeholder="e.g. Emma Wilson" maxLength={160} />
              </div>
              <div>
                <label className="block text-sm font-medium text-forest-700 mb-2">Country</label>
                <input value={country} onChange={(e) => setCountry(e.target.value)} className="input-base" placeholder="e.g. Germany" maxLength={80} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-forest-700 mb-2">Your review *</label>
              <textarea value={text} onChange={(e) => setText(e.target.value)} className="input-base" rows={5} placeholder="How was your journey? What did Sampa show you that you will never forget?" maxLength={5000} />
            </div>
            {error && <p className="text-sm text-red-700 bg-red-50 rounded-lg px-4 py-3">{error}</p>}
            <button type="submit" disabled={busy} className="btn-primary w-full sm:w-auto px-10">
              {busy ? 'Sending…' : 'Submit Review'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
