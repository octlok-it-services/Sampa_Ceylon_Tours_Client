import { useQuery } from '@tanstack/react-query';
import { api } from '../../../config/api.js';
import { Spinner } from '../../../components/ui/Spinner.jsx';
import { BookingStatusBadge } from './BookingStatusBadge.jsx';
import { QuotationCard } from './QuotationCard.jsx';
import { formatLkr, formatDate } from '../../../utils/format.js';

export function BookingDetail({ reference, onUpdated }) {
  const q = useQuery({
    queryKey: ['public-booking', reference],
    queryFn: async () => (await api.get('/public/bookings/' + reference)).data.data,
    refetchInterval: 30000,
  });

  if (q.isLoading) return <Spinner />;
  if (q.isError || !q.data) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-4 text-center">
        <h2 className="text-3xl font-display text-forest-700 mb-3">Booking not found</h2>
        <p className="text-charcoal-500 mb-6">We couldn't find a booking with that reference.</p>
      </div>
    );
  }

  const b = q.data;
  const trip = b.customTrip || null;
  const activeQuotation = (b.quotations || []).find((x) => x.status === 'pending');
  const allQuotations = b.quotations || [];

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="bg-white rounded-2xl border border-cream-200 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Booking Reference</div>
            <div className="text-2xl font-mono font-bold text-forest-700">{b.reference}</div>
            <div className="text-sm text-charcoal-400 mt-1">Submitted {formatDate(b.createdAt)}</div>
          </div>
          <BookingStatusBadge status={b.status} />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-cream-200">
          <div>
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Name</div>
            <div className="text-charcoal-700 text-sm">{b.customerName}</div>
          </div>
          <div>
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Email</div>
            <div className="text-charcoal-700 text-sm break-all">{b.customerEmail}</div>
          </div>
          <div>
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Preferred Date</div>
            <div className="text-charcoal-700 text-sm">{formatDate(b.preferredDate) || '—'}</div>
          </div>
          <div>
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Estimated Price</div>
            <div className="text-forest-700 text-sm font-medium">{formatLkr(b.totalEstimatedLkr)}</div>
          </div>
        </div>
      </div>

      {/* QUOTATIONS */}
      {allQuotations.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-display text-forest-700">Quotations</h2>
          {allQuotations.map((qt) => (
            <QuotationCard
              key={qt.id}
              quotation={qt}
              reference={b.reference}
              bookingStatus={b.status}
              onUpdated={(data) => {
                q.refetch();
                if (onUpdated) onUpdated(data);
              }}
            />
          ))}
        </div>
      )}

      {/* TRIP DETAILS */}
      {trip && (
        <div className="bg-white rounded-2xl border border-cream-200 p-6 sm:p-8">
          <h2 className="text-xl font-display text-forest-700 mb-4">Your Trip</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 text-sm">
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
          </div>

          {trip.itinerary && trip.itinerary.length > 0 && (
            <div className="space-y-5 mt-6 pt-6 border-t border-cream-200">
              <h3 className="font-display text-forest-700">Suggested Itinerary</h3>
              {trip.itinerary.map((day) => (
                <div key={day.day} className="border-l-2 border-earth-400 pl-4">
                  <div className="text-xs uppercase tracking-wider text-earth-600 mb-1">Day {day.day}</div>
                  <div className="font-medium text-forest-700 mb-1">{day.title}</div>
                  <ul className="text-sm text-charcoal-500 space-y-1">
                    {(day.schedule || []).map((s, i) => (
                      <li key={i} className="flex gap-3">
                        <span className="text-earth-600 font-medium w-12 flex-shrink-0">{s.time}</span>
                        <span>{s.activity}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {trip.costBreakdown && (
            <div className="mt-6 pt-6 border-t border-cream-200">
              <h3 className="font-display text-forest-700 mb-3">Cost Breakdown (Estimate)</h3>
              <div className="space-y-1.5 text-sm">
                {(trip.costBreakdown.items || []).map((item, i) => (
                  <div key={i} className="flex justify-between gap-2">
                    <span className="text-charcoal-500">{item.label}</span>
                    <span className="text-charcoal-700 font-medium whitespace-nowrap">{formatLkr(item.amountLkr)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between mt-3 pt-3 border-t border-cream-200 text-base font-medium">
                <span className="text-forest-700">Estimated Total</span>
                <span className="text-forest-700">{formatLkr(trip.costBreakdown.totalLkr)}</span>
              </div>
            </div>
          )}

          {trip.additionalRequirements && (
            <div className="mt-6 pt-6 border-t border-cream-200">
              <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Additional Requirements</div>
              <p className="text-sm text-charcoal-600 whitespace-pre-line">{trip.additionalRequirements}</p>
            </div>
          )}
        </div>
      )}

      {/* NOTES */}
      {b.notes && (
        <div className="bg-cream-50 border border-cream-200 rounded-2xl p-6">
          <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-2">Updates</div>
          <p className="text-sm text-charcoal-600 whitespace-pre-line">{b.notes}</p>
        </div>
      )}
    </div>
  );
}
