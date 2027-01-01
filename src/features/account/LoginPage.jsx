// Sampa Ceylon Tours tourist account — WhatsApp sign-in (email backup).
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../config/api.js';
import { COUNTRIES, dialFor } from './countries.js';

export default function LoginPage() {
  const [mode, setMode] = useState('whatsapp');
  const [country, setCountry] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [noAccount, setNoAccount] = useState(false);
  const [error, setError] = useState('');

  function pickCountry(c) {
    setCountry(c);
    const dial = dialFor(c);
    if (!phone || /^\+[0-9]{1,4}\s?$/.test(phone)) setPhone(dial + ' ');
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      let res;
      if (mode === 'whatsapp') {
        res = await api.post('/account/whatsapp-link', { phone: phone });
      } else {
        res = await api.post('/account/magic-link', { email: email });
      }
      if (res && res.data && res.data.data && res.data.data.accountExists === false) setNoAccount(true);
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
        <h1 className="font-display text-3xl text-forest-700 mb-2">Sign in</h1>
        <p className="text-charcoal-500 mb-8">
          {mode === 'whatsapp'
            ? 'Enter your WhatsApp number and we will send you a sign-in link. No password to remember.'
            : 'Enter your email and we will send you a sign-in link. No password to remember.'}
        </p>
        {sent ? (
          <div className="bg-white rounded-2xl border border-cream-200 p-6 text-center">
            <div className="text-4xl mb-3">{noAccount ? '👋' : mode === 'whatsapp' ? '💬' : '✉️'}</div>
            <h2 className="font-display text-xl text-forest-700 mb-2">{noAccount ? 'No account yet' : mode === 'whatsapp' ? 'Check your WhatsApp' : 'Check your email'}</h2>
            <p className="text-charcoal-500 text-sm">
              {mode === 'whatsapp'
                ? <span>A sign-in link is on its way to WhatsApp for <strong>{phone}</strong>. It is valid for 30 minutes.</span>
                : <span>A sign-in link is on its way to <strong>{email}</strong>. It is valid for 30 minutes.</span>}
            </p>
            {noAccount && (
              <div>
                <p className="text-charcoal-500 text-sm mt-3">We could not find an account for <strong>{mode === 'whatsapp' ? phone : email}</strong>. Create a free account first - it takes less than a minute, no password needed.</p>
                <Link to="/account/register" className="btn-primary inline-block mt-5">Create free account</Link>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={submit} className="bg-white rounded-2xl border border-cream-200 p-6 space-y-4">
            {mode === 'whatsapp' ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Country</label>
                  <select required value={country} onChange={function (e) { pickCountry(e.target.value); }} className="input-base w-full">
                    <option value="">Select your country</option>
                    {COUNTRIES.map(function (c) { return <option key={c.name} value={c.name}>{c.name}</option>; })}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-charcoal-700 mb-1.5">WhatsApp number</label>
                  <input required value={phone} onChange={function (e) { setPhone(e.target.value); }} className="input-base w-full" placeholder="+49 170 1234567" />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Email</label>
                <input required type="email" value={email} onChange={function (e) { setEmail(e.target.value); }} className="input-base w-full" placeholder="you@example.com" />
              </div>
            )}
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
              {busy ? 'Sending…' : mode === 'whatsapp' ? 'WhatsApp me a sign-in link' : 'Email me a sign-in link'}
            </button>
            <p className="text-sm text-charcoal-500 text-center">
              {mode === 'whatsapp' ? (
                <button type="button" onClick={function () { setMode('email'); }} className="text-forest-700 font-medium hover:underline">Use email instead</button>
              ) : (
                <button type="button" onClick={function () { setMode('whatsapp'); }} className="text-forest-700 font-medium hover:underline">Use WhatsApp instead</button>
              )}
            </p>
            <p className="text-sm text-charcoal-500 text-center">New to Sampa Ceylon Tours? <Link to="/account/register" className="text-forest-700 font-medium hover:underline">Create an account</Link></p>
          </form>
        )}
      </div>
    </section>
  );
}
