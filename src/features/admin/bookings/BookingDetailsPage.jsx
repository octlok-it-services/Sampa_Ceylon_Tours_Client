import { useQuery } from '@tanstack/react-query';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../../config/api.js';
import { Spinner } from '../../../components/ui/Spinner.jsx';
import { BookingStatusBadge } from '../../booking/components/BookingStatusBadge.jsx';
import { formatLkr, formatDate } from '../../../utils/format.js';
import { QuotationForm } from './components/QuotationForm.jsx';
import { StatusTransition } from './components/StatusTransition.jsx';
import { TravelersPanel } from './components/TravelersPanel.jsx';
import { CustomerNotePanel } from './components/CustomerNotePanel.jsx';

export default function BookingDetailsPage() {
  const { id } = useParams();
  const q = useQuery({
    queryKey: ['admin', 'booking', id],
    queryFn: async () => (await api.get('/admin/bookings/' + id)).data.data,
    refetchInterval: 20000,
  });

  if (q.isLoading) return <Spinner />;
  if (q.isError || !q.data) {
    return (
      <div className="text-center py-12">
        <h3 className="text-xl font-display text-forest-700 mb-2">Booking not found</h3>
        <Link to="/admin/bookings" className="text-forest-600 hover:underline">← Back to bookings</Link>
      </div>
    );
  }

  const b = q.data;
  const trip = b.customTrip;

  return (
    <div className="space-y-6">
      <Link to="/admin/bookings" className="text-sm text-charcoal-400 hover:text-forest-700">← All bookings</Link>

      {/* Header */}
      <div className="bg-white rounded-2xl border border-cream-200 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Reference</div>
            <div className="text-2xl font-mono font-bold text-forest-700">{b.reference}</div>
            <div className="text-sm text-charcoal-400 mt-1">Submitted {formatDate(b.createdAt)}</div>
          </div>
          <BookingStatusBadge status={b.status} />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-cream-200">
          <div>
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Customer</div>
            <div className="text-charcoal-700 text-sm">{b.customerName}</div>
            <div className="text-charcoal-400 text-xs break-all">{b.customerEmail}</div>
            {b.customerPhone && <div className="text-charcoal-400 text-xs">{b.customerPhone}</div>}
            {b.customerCountry && <div className="text-charcoal-400 text-xs">{b.customerCountry}</div>}
          </div>
          <div>
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Preferred Date</div>
            <div className="text-charcoal-700 text-sm">{formatDate(b.preferredDate) || '—'}</div>
          </div>
          <div>
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Estimate</div>
            <div className="text-forest-700 text-sm font-medium">{formatLkr(b.totalEstimatedLkr)}</div>
          </div>
          <div>
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Final</div>
            <div className="text-forest-700 text-sm font-medium">{b.totalFinalLkr !== null ? formatLkr(b.totalFinalLkr) : '—'}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Trip details */}
          {trip && (
            <div className="bg-white rounded-2xl border border-cream-200 p-6">
              <h3 className="text-lg font-display text-forest-700 mb-4">Trip Details</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 text-sm">
                <div>
                  <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Starting</div>
                  <div className="text-forest-700 font-medium">{trip.startingLocation}</div>
                </div>
                <div>
                  <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Duration</div>
                  <div className="text-forest-700 font-medium">{trip.durationDays} day{trip.durationDays === 1 ? '' : 's'}</div>
                </div>
                <div>
                  <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Adults</div>
                  <div className="text-forest-700 font-medium">{trip.adults}</div>
                </div>
                <div>
                  <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Children</div>
                  <div className="text-forest-700 font-medium">{trip.children || 0}</div>
                </div>
                <div>
                  <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Infants</div>
                  <div className="text-forest-700 font-medium">{trip.infants || 0}</div>
                </div>
                <div>
                  <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Transport</div>
                  <div className="text-forest-700 font-medium">{trip.transportationName || '—'}</div>
                </div>
                <div>
                  <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Client budget</div>
                  <div className="text-earth-600 font-semibold">{trip.budgetAmount ? (trip.budgetCurrency || 'LKR') + ' ' + Number(trip.budgetAmount).toLocaleString('en-US') : 'Not suggested'}</div>
                </div>
                <div>
                  <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Estimate</div>
                  <div className="text-forest-700 font-medium">{trip.estimatedTotalLkr ? formatLkr(trip.estimatedTotalLkr) : '—'}</div>
                </div>
              </div>

              {trip.stops && trip.stops.length > 0 && (
                <div className="mb-6">
                  <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-2">Stops</div>
                  <div className="flex flex-wrap items-center gap-1.5 text-sm">
                    {trip.stops.map((name, i) => (
                      <span key={i} className="inline-flex items-center gap-1.5">
                        <span className="px-2.5 py-1 rounded-full bg-forest-50 text-forest-700 text-xs font-medium">{i + 1}. {name}</span>
                        {i < trip.stops.length - 1 && <span className="text-charcoal-300">→</span>}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {trip.activityNames && trip.activityNames.length > 0 && (
                <div className="mb-6">
                  <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-2">Activities</div>
                  <div className="flex flex-wrap gap-1.5">
                    {trip.activityNames.map((name, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-full bg-earth-50 text-earth-700 text-xs">{name}</span>
                    ))}
                  </div>
                </div>
              )}

              {trip.preferences && trip.preferences.length > 0 && (
                <div className="mb-6">
                  <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-2">Preferences</div>
                  <div className="flex flex-wrap gap-1.5">
                    {trip.preferences.map((p, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-full bg-cream-100 text-charcoal-600 text-xs">{p}</span>
                    ))}
                  </div>
                </div>
              )}

              {trip.itinerary && trip.itinerary.length > 0 && (
                <div className="pt-4 border-t border-cream-200">
                  <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-3">Itinerary</div>
                  <div className="space-y-4">
                    {trip.itinerary.map((day) => (
                      <div key={day.day} className="border-l-2 border-earth-400 pl-3">
                        <div className="text-xs uppercase text-earth-600 mb-1">Day {day.day}</div>
                        <div className="font-medium text-forest-700 text-sm mb-1">{day.title}</div>
                        <ul className="text-xs text-charcoal-500 space-y-0.5">
                          {(day.schedule || []).map((s, i) => (
                            <li key={i}><span className="text-earth-600 font-medium inline-block w-10">{s.time}</span>{s.activity}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {trip.additionalRequirements && (
                <div className="mt-6 pt-4 border-t border-cream-200">
                  <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Requirements</div>
                  <p className="text-sm text-charcoal-600 whitespace-pre-line">{trip.additionalRequirements}</p>
                </div>
              )}
            </div>
          )}

          {/* Quotation history */}
          <div className="bg-white rounded-2xl border border-cream-200 p-6">
            <h3 className="text-lg font-display text-forest-700 mb-4">Quotation History</h3>
            {b.quotations.length === 0 ? (
              <p className="text-sm text-charcoal-400">No quotations sent yet.</p>
            ) : (
              <div className="space-y-3">
                {b.quotations.map((qt) => (
                  <div key={qt.id} className="p-4 rounded-lg border border-cream-200 bg-cream-50">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-mono text-xs text-forest-700">{qt.reference}</div>
                        <div className="text-lg font-display text-forest-700 mt-1">{formatLkr(qt.totalLkr)}</div>
                        {qt.currencyCode !== 'LKR' && qt.totalDisplay !== null && (
                          <div className="text-xs text-charcoal-400">
                            ≈ {qt.currencyCode} {Number(qt.totalDisplay).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                          </div>
                        )}
                        {qt.message && <p className="text-xs text-charcoal-500 mt-2 whitespace-pre-line">{qt.message}</p>}
                      </div>
                      <div className="text-right text-xs">
                        <span className={
                          'px-2 py-0.5 rounded-full ' +
                          (qt.status === 'pending' ? 'bg-amber-100 text-amber-800' :
                           qt.status === 'accepted' ? 'bg-green-100 text-green-700' :
                           qt.status === 'declined' ? 'bg-red-100 text-red-700' :
                           'bg-gray-100 text-gray-600')
                        }>
                          {qt.status}
                        </span>
                        <div className="text-charcoal-400 mt-2">{formatDate(qt.createdAt)}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <TravelersPanel
            bookingId={b.id}
            travelers={b.travelers}
            onUpdated={(data) => q.refetch()}
          />
        </div>

        <div className="lg:col-span-1 space-y-6">
          <StatusTransition
            bookingId={b.id}
            currentStatus={b.status}
            onUpdated={(data) => q.refetch()}
          />

          <QuotationForm
            bookingId={b.id}
            onCreated={() => q.refetch()}
          />

          <CustomerNotePanel booking={b} onUpdated={() => q.refetch()} />

          <div className="bg-cream-50 border border-cream-200 rounded-2xl p-5 text-xs text-charcoal-500 leading-relaxed">
            <strong className="text-forest-700 block mb-1">Quick tips</strong>
            • Sending a quotation updates the status to "Quotation Sent" automatically.<br />
            • Customer accepts/declines via the link in their email.<br />
            • Use "Change Status" to mark payments, cancellations, etc.
          </div>
        </div>
      </div>
    </div>
  );
}
