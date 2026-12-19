import { useState } from 'react';
import { api } from '../../../config/api.js';
import { formatLkr, formatDate } from '../../../utils/format.js';
import { Button } from '../../../components/ui/Button.jsx';

const STATUS_LABEL = {
  pending: 'Awaiting your decision',
  accepted: 'You accepted this quotation',
  declined: 'You declined this quotation',
  superseded: 'Replaced by a newer quotation',
  expired: 'Expired',
};

export function QuotationCard({ quotation, reference, bookingStatus, onUpdated }) {
  const [working, setWorking] = useState(null);
  const [error, setError] = useState('');
  const isPending = quotation.status === 'pending';
  const canAct = isPending && bookingStatus === 'quotation_sent';

  async function accept() {
    if (!window.confirm('Accept this quotation? Your booking will be confirmed.')) return;
    setError('');
    setWorking('accept');
    try {
      const r = await api.post('/public/bookings/' + reference + '/accept-quotation', {});
      if (onUpdated) onUpdated(r.data.data);
    } catch (err) {
      setError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Failed to accept');
    } finally {
      setWorking(null);
    }
  }

  async function decline() {
    const reason = window.prompt('Optional: tell us why you are declining', '');
    if (reason === null) return;
    setError('');
    setWorking('decline');
    try {
      const r = await api.post('/public/bookings/' + reference + '/decline-quotation', { reason: reason || undefined });
      if (onUpdated) onUpdated(r.data.data);
    } catch (err) {
      setError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Failed to decline');
    } finally {
      setWorking(null);
    }
  }

  return (
    <div
      className={
        'rounded-2xl border-2 p-6 ' +
        (isPending && bookingStatus === 'quotation_sent'
          ? 'border-earth-400 bg-earth-200/30'
          : 'border-cream-200 bg-white')
      }
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Quotation</div>
          <div className="font-mono text-sm text-forest-700">{quotation.reference}</div>
        </div>
        <span
          className={
            'text-xs px-2.5 py-1 rounded-full font-medium ' +
            (quotation.status === 'pending' ? 'bg-amber-100 text-amber-800' :
             quotation.status === 'accepted' ? 'bg-green-100 text-green-700' :
             quotation.status === 'declined' ? 'bg-red-100 text-red-700' :
             'bg-gray-100 text-gray-600')
          }
        >
          {STATUS_LABEL[quotation.status] || quotation.status}
        </span>
      </div>

      <div className="text-2xl font-display text-forest-700 mb-1">{formatLkr(quotation.totalLkr)}</div>
      {quotation.currencyCode && quotation.currencyCode !== 'LKR' && quotation.totalDisplay !== null && (
        <div className="text-sm text-charcoal-400 mb-2">
          ≈ {quotation.currencyCode} {Number(quotation.totalDisplay).toLocaleString(undefined, { maximumFractionDigits: 0 })}
        </div>
      )}

      {quotation.validUntil && (
        <div className="text-xs text-charcoal-400 mb-2">Valid until {formatDate(quotation.validUntil)}</div>
      )}

      {quotation.message && (
        <div className="mt-3 p-3 rounded-lg bg-white border border-cream-200 text-sm text-charcoal-600 whitespace-pre-line">
          {quotation.message}
        </div>
      )}

      {error && <div className="mt-3 text-sm text-red-600">{error}</div>}

      {canAct && (
        <div className="mt-4 flex flex-wrap gap-3">
          <Button onClick={accept} loading={working === 'accept'} disabled={!!working} className="!py-2 flex-1">
            Accept Quotation
          </Button>
          <Button onClick={decline} loading={working === 'decline'} disabled={!!working} variant="secondary" className="!py-2 flex-1">
            Decline
          </Button>
        </div>
      )}
    </div>
  );
}
