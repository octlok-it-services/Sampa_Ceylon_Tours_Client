import { useTripBuilder } from '../../hooks/useTripBuilder.js';
import { formatLkr, formatDate } from '../../../../utils/format.js';

export default function Step10ReviewItinerary() {
  const { data, estimate, estimateLoading, estimateError, destinations, activities, transportation } = useTripBuilder();

  const chosenDests = destinations.filter((d) => data.destinationIds.includes(d.id));
  const chosenActs = activities.filter((a) => data.activityIds.includes(a.id));
  const chosenTransport = transportation.find((t) => t.id === data.transportationId);
  const totalTravelers = (Number(data.adults) || 0) + (Number(data.children) || 0) + (Number(data.infants) || 0);

  return (
    <div className="space-y-6">
      {/* TRIP SUMMARY */}
      <div className="bg-white rounded-2xl border border-cream-200 p-6 sm:p-8">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-cream-200 px-3 py-1 text-[10px] font-display font-semibold uppercase tracking-[0.22em] text-[#A67C2E] mb-3"><span className="w-1.5 h-1.5 rounded-full bg-earth-500" />Step 8 of 8</p>
      <h2 className="text-2xl font-display text-forest-700 mb-6">Review your trip</h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Starting</div>
            <div className="font-medium text-forest-700">{data.startingLocation}</div>
          </div>
          <div>
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Duration</div>
            <div className="font-medium text-forest-700">{data.durationDays} day{data.durationDays === 1 ? '' : 's'}</div>
          </div>
          <div>
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Travelers</div>
            <div className="font-medium text-forest-700">{totalTravelers}</div>
          </div>
          <div>
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Preferred date</div>
            <div className="font-medium text-forest-700">{formatDate(data.preferredDate) || '—'}</div>
          </div>
        </div>

        {chosenDests.length > 0 && (
          <div className="mt-6">
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-2">Destinations</div>
            <div className="flex flex-wrap gap-2">
              {chosenDests.map((d) => (
                <span key={d.id} className="px-3 py-1 rounded-full bg-forest-50 text-forest-700 text-sm">{d.name}</span>
              ))}
            </div>
          </div>
        )}

        {chosenActs.length > 0 && (
          <div className="mt-4">
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-2">Activities</div>
            <div className="flex flex-wrap gap-2">
              {chosenActs.map((a) => (
                <span key={a.id} className="px-3 py-1 rounded-full bg-cream-200 text-charcoal-600 text-sm">{a.name}</span>
              ))}
            </div>
          </div>
        )}

        {chosenTransport && (
          <div className="mt-4 text-sm">
            <span className="text-charcoal-400">Transport:</span>{' '}
            <span className="text-forest-700 font-medium">{chosenTransport.name}</span>
          </div>
        )}
      </div>

      {/* ITINERARY */}
      {estimateLoading && (
        <div className="bg-white rounded-2xl border border-cream-200 p-8 text-center text-charcoal-400">
          Building your itinerary…
        </div>
      )}

      {estimateError && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-sm text-red-700">
          {estimateError}
        </div>
      )}

      {!estimateLoading && estimate && (
        <>
          <div className="bg-white rounded-2xl border border-cream-200 p-6 sm:p-8">
            <h3 className="text-xl font-display text-forest-700 mb-4">Suggested Itinerary</h3>
            <div className="space-y-6">
              {estimate.itinerary.map((day) => (
                <div key={day.day} className="border-l-2 border-earth-400 pl-4">
                  <div className="text-xs uppercase tracking-wider text-earth-600 mb-1">Day {day.day}</div>
                  <h4 className="font-display text-forest-700 mb-2">{day.title}</h4>
                  <ul className="space-y-1.5 text-sm text-charcoal-600">
                    {day.schedule.map((s, i) => (
                      <li key={i} className="flex gap-3">
                        <span className="text-earth-600 font-medium w-12 flex-shrink-0">{s.time}</span>
                        <span>{s.activity}</span>
                      </li>
                    ))}
                  </ul>
                  {day.notes && (
                    <p className="text-xs text-charcoal-400 mt-2 italic">{day.notes}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-6 pt-4 border-t border-cream-200 flex flex-wrap gap-x-8 gap-y-2 text-sm text-charcoal-500">
              <span>🚗 {Math.round(estimate.route.totalDriveKm)} km · {Math.round(estimate.route.totalDriveMinutes / 60)}h drive total</span>
            </div>
          </div>

          {/* COST BREAKDOWN */}
          <div className="bg-white rounded-2xl border border-cream-200 p-6 sm:p-8">
            <h3 className="text-xl font-display text-forest-700 mb-4">Estimated Cost</h3>
            <div className="space-y-2 text-sm">
              {estimate.costBreakdown.items.map((item, i) => (
                <div key={i} className="flex justify-between gap-2">
                  <span className="text-charcoal-500">{item.label}</span>
                  <span className="text-charcoal-700 font-medium whitespace-nowrap">{formatLkr(item.amountLkr)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between mt-4 pt-4 border-t border-cream-200 text-lg font-medium">
              <span className="text-forest-700">Estimated Total</span>
              <span className="text-forest-700">{formatLkr(estimate.costBreakdown.totalLkr)}</span>
            </div>
            {estimate.costBreakdown.displayCurrency && estimate.costBreakdown.displayCurrency.code !== 'LKR' && (
              <div className="flex justify-between text-sm text-charcoal-400 mt-1">
                <span>In {estimate.costBreakdown.displayCurrency.code}</span>
                <span>
                  {estimate.costBreakdown.displayCurrency.symbol}{' '}
                  {Number(estimate.costBreakdown.displayCurrency.total).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </span>
              </div>
            )}
            <p className="text-xs text-charcoal-400 mt-4 leading-relaxed">
              This is an estimate — your guide will review and send a final quotation. You won't be charged until you
              accept the quotation.
            </p>
          </div>

          {/* NOTES */}
          {estimate.notes && estimate.notes.length > 0 && (
            <div className="bg-earth-200/40 border border-earth-300 rounded-2xl p-6">
              <h3 className="font-display text-forest-700 mb-2">Good to Know</h3>
              <ul className="space-y-1.5 text-sm text-charcoal-600">
                {estimate.notes.map((n, i) => (
                  <li key={i} className="flex gap-2"><span>•</span><span>{n}</span></li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      {/* CUSTOMER INFO */}
      <div className="bg-white rounded-2xl border border-cream-200 p-6 sm:p-8">
        <h3 className="text-xl font-display text-forest-700 mb-4">Your Contact</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Name</div>
            <div className="text-charcoal-700">{data.customerName}</div>
          </div>
          <div>
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Email</div>
            <div className="text-charcoal-700 break-all">{data.customerEmail}</div>
          </div>
          <div>
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Country</div>
            <div className="text-charcoal-700">{data.customerCountry}</div>
          </div>
          {data.customerPhone && (
            <div>
              <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Phone</div>
              <div className="text-charcoal-700">{data.customerPhone}</div>
            </div>
          )}
        </div>
        {data.additionalRequirements && (
          <div className="mt-4">
            <div className="text-xs text-charcoal-400 uppercase tracking-wider mb-1">Additional requirements</div>
            <p className="text-sm text-charcoal-600 whitespace-pre-line">{data.additionalRequirements}</p>
          </div>
        )}
      </div>

      {/* WHAT HAPPENS NEXT */}
      <div className="bg-forest-50 border border-forest-100 rounded-2xl p-6">
        <h3 className="font-display text-forest-700 mb-3">What happens next?</h3>
        <ol className="space-y-2 text-sm text-charcoal-600 list-decimal list-inside">
          <li>You submit your request — we generate a booking reference instantly.</li>
          <li>Your guide reviews the itinerary and dates (usually within 24 hours).</li>
          <li>You receive a final quotation by email.</li>
          <li>Accept or decline the quotation — nothing is charged until you accept.</li>
          <li>Once accepted, your booking is confirmed.</li>
        </ol>
      </div>
    </div>
  );
}
