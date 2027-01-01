// Sampa Ceylon Tours tourist account — create account (no password).
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/hooks/useAuth.js';
import { api } from '../../config/api.js';
import { COUNTRIES, dialFor } from './countries.js';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [form, setForm] = useState({ fullName: '', country: '', phone: '', email: '' });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  function setCountry(country) {
    const dial = dialFor(country);
    setForm(function (f) {
      const phone = !f.phone || /^\+[0-9]{1,4}\s?$/.test(f.phone) ? dial + ' ' : f.phone;
      return Object.assign({}, f, { country: country, phone: phone });
    });
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await api.post('/account/register', form);
      if (r.data.data && r.data.data.instant) {
        setSession(r.data.data.user, r.data.data.accessToken);
        const pendingTour = localStorage.getItem('sltg.pendingTour');
        navigate(pendingTour ? '/tours/' + pendingTour : '/my-account', { replace: true });
        return;
      }
      setSent(true);
    } catch (err) {
      const msg = err.response && err.response.data && err.response.data.error && err.response.data.error.message;
      setError(msg || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="py-16 px-4 bg-cream-50">
      <div className="max-w-md mx-auto">
        <h1 className="font-display text-3xl text-forest-700 mb-2">Create your account</h1>
        <p className="text-charcoal-500 mb-8">No password needed. We send your sign-in link to WhatsApp — your trips, quotations and confirmations will live here.</p>
        {sent ? (
          <div className="bg-white rounded-2xl border border-cream-200 p-6 text-center">
            <div className="text-4xl mb-3">✉️</div>
            <h2 className="font-display text-xl text-forest-700 mb-2">Check your WhatsApp</h2>
            <p className="text-charcoal-500 text-sm">We sent a sign-in link to your WhatsApp <strong>{form.phone}</strong>. It is valid for 30 minutes.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="bg-white rounded-2xl border border-cream-200 p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Full name</label>
              <input required value={form.fullName} onChange={function (e) { setForm(Object.assign({}, form, { fullName: e.target.value })); }} className="input-base w-full" placeholder="Emma Weber" />
            </div>
            <div>
              <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Country</label>
              <select required value={form.country} onChange={function (e) { setCountry(e.target.value); }} className="input-base w-full">
                <option value="">Select your country</option>
                {COUNTRIES.map(function (c) { return <option key={c.name} value={c.name}>{c.name}</option>; })}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Phone / WhatsApp</label>
              <input required value={form.phone} onChange={function (e) { setForm(Object.assign({}, form, { phone: e.target.value })); }} className="input-base w-full" placeholder="+49 170 1234567" />
            </div>
            <div>
              <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Email</label>
              <input required type="email" value={form.email} onChange={function (e) { setForm(Object.assign({}, form, { email: e.target.value })); }} className="input-base w-full" placeholder="you@example.com" />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">{busy ? 'Sending…' : 'Email me a sign-in link'}</button>
            <p className="text-sm text-charcoal-500 text-center">Already have an account? <Link to="/account/login" className="text-forest-700 font-medium hover:underline">Sign in</Link></p>
          </form>
        )}
      </div>
    </section>
  );
}
