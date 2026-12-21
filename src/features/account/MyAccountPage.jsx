// Sampa Ceylon Tours tourist account — profile + my trips.
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, getAccessToken } from '../../config/api.js';
import { useAuth } from '../auth/hooks/useAuth.js';
import { COUNTRIES } from './countries.js';

const STATUS_LABEL = {
  new_request: 'Request received',
  under_review: 'Under review',
  quotation_sent: 'Quotation sent',
  awaiting_customer_approval: 'Awaiting your approval',
  confirmed: 'Confirmed',
  payment_pending: 'Payment pending',
  partially_paid: 'Partially paid',
  fully_paid: 'Fully paid',
  completed: 'Completed',
  cancelled: 'Cancelled',
  rejected: 'Not available',
};
const STEPS = ['Request received', 'Under review', 'Quotation', 'Confirmed', 'Completed'];
const STEP_INDEX = {
  new_request: 0, under_review: 1, quotation_sent: 2, awaiting_customer_approval: 2,
  confirmed: 3, payment_pending: 3, partially_paid: 3, fully_paid: 3, completed: 4,
};

function fmtLkr(n) {
  return n === null || n === undefined ? null : 'LKR ' + Number(n).toLocaleString('en-US');
}
function fmtDate(d) {
  return d ? String(d).slice(0, 10) : '—';
}

function Progress({ status }) {
  const idx = STEP_INDEX[status];
  if (idx === undefined) return null;
  return (
    <div className="flex items-center gap-1 mt-3">
      {STEPS.map(function (label, i) {
        return (
          <div key={label} className="flex-1">
            <div className={'h-1.5 rounded-full ' + (i <= idx ? 'bg-forest-600' : 'bg-cream-200')} />
            <div className={'mt-1 text-[10px] leading-tight ' + (i <= idx ? 'text-forest-700 font-medium' : 'text-charcoal-400')}>{label}</div>
          </div>
        );
      })}
    </div>
  );
}

export default function MyAccountPage() {
  const { user, logout, setSession } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState(null);
  const [profile, setProfile] = useState(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const tripsQ = useQuery({
    queryKey: ['account', 'bookings'],
    queryFn: async function () { return (await api.get('/account/bookings')).data.data; },
  });
  const detailQ = useQuery({
    queryKey: ['account', 'booking', selected],
    enabled: !!selected,
    queryFn: async function () { return (await api.get('/account/bookings/' + selected)).data.data; },
  });
  const meQ = useQuery({
    queryKey: ['account', 'me'],
    queryFn: async function () { return (await api.get('/account/me')).data.data.user; },
  });
  const settingsQ = useQuery({
    queryKey: ['public', 'settings'],
    queryFn: async function () { return (await api.get('/public/settings')).data.data; },
  });

  useEffect(function () {
    if (user && !profile) {
      setProfile({ fullName: user.fullName || '', country: user.country || '', phone: user.phone || '' });
    }
  }, [user]);

  const whatsapp = settingsQ.data && settingsQ.data.contact_whatsapp
    ? String(settingsQ.data.contact_whatsapp).replace(/[^0-9]/g, '')
    : '';

  async function saveProfile(e) {
    e.preventDefault();
    setBusy(true);
    setSaved(false);
    try {
      const r = await api.patch('/account/me', profile);
      setSession(r.data.data.user, getAccessToken());
      setSaved(true);
    } catch (err) {
      alert('Could not save. Please check the details and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function respondQuotation(action) {
    if (!selected) return;
    setBusy(true);
    try {
      await api.post('/public/bookings/' + selected + '/' + action + '-quotation', {});
      await queryClient.invalidateQueries({ queryKey: ['account'] });
    } catch (err) {
      alert('Could not update. Please try again or message Sampa.');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await logout();
    navigate('/');
  }

  const trips = tripsQ.data || [];
  const detail = detailQ.data;
  const quotation = detail && detail.quotations && detail.quotations.length > 0 ? detail.quotations[0] : null;
  const canRespond = detail && quotation && (detail.status === 'quotation_sent' || detail.status === 'awaiting_customer_approval');

  return (
    <section className="py-12 px-4 bg-cream-50">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl text-forest-700">My Trips</h1>
            <p className="text-charcoal-500 mt-1">Ayubowan{user && user.fullName ? ', ' + user.fullName.split(' ')[0] : ''} — your Sri Lanka trips with Sampa Ceylon Tours.</p>
          </div>
          <button onClick={signOut} className="text-sm font-medium text-charcoal-500 hover:text-forest-700 underline">Sign out</button>
        </div>

        {meQ.data && !meQ.data.emailVerified && (
          <div className="mb-6 rounded-2xl bg-earth-50 border border-earth-100 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-charcoal-700">Verify your WhatsApp number to see every trip booked with <strong>{meQ.data.email}</strong>. We sent you a sign-in link — click it once.</p>
            <button onClick={function () { api.post('/account/magic-link', { email: meQ.data.email }).then(function () { alert('Sign-in link sent to ' + meQ.data.email); }); }} className="text-sm font-semibold text-forest-700 hover:underline">Resend link</button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {tripsQ.isLoading && <p className="text-charcoal-500">Loading your trips…</p>}
            {!tripsQ.isLoading && trips.length === 0 && (
              <div className="bg-white rounded-2xl border border-cream-200 p-8 text-center">
                <div className="text-4xl mb-3">🗺️</div>
                <h2 className="font-display text-xl text-forest-700 mb-2">No trips yet</h2>
                <p className="text-charcoal-500 text-sm mb-6">Build your own Sri Lanka journey and it will appear here.</p>
                <Link to="/trip-builder" className="btn-primary inline-block">Customize Your Trip</Link>
              </div>
            )}
            {trips.map(function (b) {
              const price = fmtLkr(b.totalFinalLkr !== null && b.totalFinalLkr !== undefined ? b.totalFinalLkr : b.totalEstimatedLkr);
              const isOpen = selected === b.reference;
              return (
                <div key={b.reference} className="bg-white rounded-2xl border border-cream-200 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="font-display text-lg text-forest-700">
                        {b.startingLocation ? 'From ' + b.startingLocation : 'Sri Lanka trip'}
                        {b.durationDays ? ' · ' + b.durationDays + (b.durationDays === 1 ? ' day' : ' days') : ''}
                      </div>
                      <div className="text-sm text-charcoal-500">
                        {b.reference} · Travel date {fmtDate(b.preferredDate)}
                        {price ? ' · ' + price : ''}
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-forest-50 text-forest-700 text-xs font-semibold">{STATUS_LABEL[b.status] || b.status}</span>
                  </div>
                  <Progress status={b.status} />
                  {b.customerNote && (
                    <div className="mt-4 rounded-xl bg-earth-50 border border-earth-100 px-4 py-3 text-sm text-charcoal-700">
                      <span className="font-semibold text-forest-700">Message from Sampa: </span>{b.customerNote}
                    </div>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button onClick={function () { setSelected(isOpen ? null : b.reference); }} className="text-sm font-medium text-forest-700 hover:underline">
                      {isOpen ? 'Hide details' : 'View details'}
                    </button>
                    {whatsapp && (
                      <a href={'https://wa.me/' + whatsapp + '?text=' + encodeURIComponent('Hi Sampa, about my trip ' + b.reference)} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-forest-700 hover:underline">Message Sampa on WhatsApp</a>
                    )}
                    {b.status === 'completed' && (
                      <Link to="/#write-review" className="text-sm font-medium text-earth-600 hover:underline">Write a review</Link>
                    )}
                  </div>

                  {isOpen && (
                    <div className="mt-4 border-t border-cream-200 pt-4">
                      {detailQ.isLoading && <p className="text-sm text-charcoal-500">Loading details…</p>}
                      {detail && detail.reference === b.reference && (
                        <div className="space-y-4 text-sm">
                          {quotation && (
                            <div className="rounded-xl bg-forest-50 border border-forest-100 p-4">
                              <div className="font-display text-forest-700 mb-1">Your quotation</div>
                              <div className="text-2xl font-display text-forest-700">
                                {quotation.totalDisplay ? quotation.currencyCode + ' ' + Number(quotation.totalDisplay).toLocaleString('en-US') : fmtLkr(quotation.totalLkr)}
                              </div>
                              <div className="text-charcoal-500">{fmtLkr(quotation.totalLkr)}{quotation.validUntil ? ' · valid until ' + fmtDate(quotation.validUntil) : ''}</div>
                              {quotation.message && <p className="mt-2 text-charcoal-700 whitespace-pre-line">{quotation.message}</p>}
                              {canRespond && (
                                <div className="mt-3 flex gap-2">
                                  <button disabled={busy} onClick={function () { respondQuotation('accept'); }} className="btn-primary disabled:opacity-60">Accept quotation</button>
                                  <button disabled={busy} onClick={function () { respondQuotation('decline'); }} className="px-4 py-2 rounded-full border border-cream-300 text-charcoal-600 font-medium disabled:opacity-60">Decline</button>
                                </div>
                              )}
                            </div>
                          )}
                          {detail.customTrip && (
                            <div className="text-charcoal-600 space-y-1">
                              <div>Starting from <strong>{detail.customTrip.startingLocation}</strong> · {detail.customTrip.durationDays} days · {detail.customTrip.adults} adult(s){detail.customTrip.children ? ', ' + detail.customTrip.children + ' child(ren)' : ''}</div>
                              {detail.customTrip.additionalRequirements && (
                                <div className="whitespace-pre-line">{detail.customTrip.additionalRequirements}</div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div>
            <form onSubmit={saveProfile} className="bg-white rounded-2xl border border-cream-200 p-5 space-y-4">
              <h2 className="font-display text-lg text-forest-700">Your details</h2>
              <div>
                <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Email</label>
                <input disabled value={user ? user.email : ''} className="input-base w-full opacity-60" />
              </div>
              {profile && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Full name</label>
                    <input value={profile.fullName} onChange={function (e) { setProfile(Object.assign({}, profile, { fullName: e.target.value })); }} className="input-base w-full" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Country</label>
                    <select value={profile.country} onChange={function (e) { setProfile(Object.assign({}, profile, { country: e.target.value })); }} className="input-base w-full">
                      <option value="">Select your country</option>
                      {COUNTRIES.map(function (c) { return <option key={c.name} value={c.name}>{c.name}</option>; })}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Phone / WhatsApp</label>
                    <input value={profile.phone} onChange={function (e) { setProfile(Object.assign({}, profile, { phone: e.target.value })); }} className="input-base w-full" />
                  </div>
                </div>
              )}
              {saved && <p className="text-sm text-forest-700">Saved ✓</p>}
              <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">{busy ? 'Saving…' : 'Save details'}</button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
