import { useTripBuilder } from '../hooks/useTripBuilder.js';
import { formatLkr } from '../../../utils/format.js';

export function TripSummarySidebar() {
  const { data, estimate, estimateLoading, estimateError, destinations, activities, transportation } = useTripBuilder();

  const chosenDests = destinations.filter((d) => data.destinationIds.includes(d.id));
  const chosenActs = activities.filter((a) => data.activityIds.includes(a.id));
  const chosenTransport = transportation.find((t) => t.id === data.transportationId);
  const totalTravelers = (Number(data.adults) || 0) + (Number(data.children) || 0) + (Number(data.infants) || 0);
  const hasBase = !!data.startingLocation && data.destinationIds.length > 0 && data.durationDays >= 1;

  return (
    <div className="sticky top-24 bg-white rounded-2xl border border-cream-200 shadow-sm p-6">
      <h3 className="font-display text-forest-700 text-lg mb-4">Your Trip So Far</h3>

      <div className="space-y-3 text-sm">
        <div className="flex justify-between">
          <span className="text-charcoal-400">Starting</span>
          <span className="font-medium text-forest-700 text-right">{data.startingLocation || '—'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-charcoal-400">Duration</span>
          <span className="font-medium text-forest-700">{data.durationDays} day{data.durationDays === 1 ? '' : 's'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-charcoal-400">Travelers</span>
          <span className="font-medium text-forest-700">{totalTravelers}</span>
        </div>

        {chosenDests.length > 0 && (
          <div>
            <div className="text-charcoal-400 mb-1">Destinations</div>
            <div className="flex flex-wrap gap-1.5">
              {chosenDests.map((d) => (
                <span key={d.id} className="px-2 py-0.5 rounded-full bg-forest-50 text-forest-700 text-xs">{d.name}</span>
              ))}
            </div>
          </div>
        )}

        {(data.placeNames || []).length > 0 && (
          <div>
            <div className="text-charcoal-400 mb-1">Selected places</div>
            <div className="flex flex-wrap gap-1.5">
              {(data.placeNames || []).map((n) => (
                <span key={n} className="px-2 py-0.5 rounded-full bg-cream-200 text-charcoal-600 text-xs">{n}</span>
              ))}
            </div>
          </div>
        )}

        {chosenActs.length > 0 && (
          <div>
            <div className="text-charcoal-400 mb-1">Activities</div>
            <div className="flex flex-wrap gap-1.5">
              {chosenActs.map((a) => (
                <span key={a.id} className="px-2 py-0.5 rounded-full bg-cream-200 text-charcoal-600 text-xs">{a.name}</span>
              ))}
            </div>
          </div>
        )}

        {chosenTransport && (
          <div className="flex justify-between">
            <span className="text-charcoal-400">Transport</span>
            <span className="font-medium text-forest-700 text-right">{chosenTransport.name}</span>
          </div>
        )}
      </div>

      <div className="mt-5 pt-5 border-t border-cream-200">
        {!hasBase && (
          <div>
            <div className="text-xs text-charcoal-400 text-center pt-2 pb-4">
              Fill in location, places and duration to see your estimated price.
            </div>
            <h4 className="text-xs uppercase tracking-wider text-earth-600 mb-3">Estimated Price</h4>
            <div className="flex justify-between text-sm font-medium">
              <span className="text-forest-700">Total</span>
              <span className="text-forest-700">{formatLkr(0)}</span>
            </div>
          </div>
        )}
        {hasBase && estimateLoading && (
          <div className="text-xs text-charcoal-400 text-center py-4">Calculating estimate…</div>
        )}
        {hasBase && estimateError && (
          <div className="text-xs text-red-500 text-center py-4">{estimateError}</div>
        )}
        {hasBase && estimate && !estimateLoading && (
          <div>
            <h4 className="text-xs uppercase tracking-wider text-earth-600 mb-3">Estimated Price</h4>
            <div className="space-y-1.5 text-xs">
              {estimate.costBreakdown.items.map((item, i) => (
                <div key={i} className="flex justify-between gap-2">
                  <span className="text-charcoal-400 flex-1">{item.label}</span>
                  <span className="text-charcoal-600 text-right whitespace-nowrap">{formatLkr(item.amountLkr)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between mt-3 pt-3 border-t border-cream-200 text-sm font-medium">
              <span className="text-forest-700">Total</span>
              <span className="text-forest-700">{formatLkr(estimate.costBreakdown.totalLkr)}</span>
            </div>
            {estimate.costBreakdown.displayCurrency && estimate.costBreakdown.displayCurrency.code !== 'LKR' && (
              <div className="flex justify-between text-xs text-charcoal-400 mt-1">
                <span>In {estimate.costBreakdown.displayCurrency.code}</span>
                <span>
                  {estimate.costBreakdown.displayCurrency.symbol}{' '}
                  {Number(estimate.costBreakdown.displayCurrency.total).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </span>
              </div>
            )}
            <p className="text-[11px] text-charcoal-400 mt-3 leading-relaxed">
              Preliminary estimate. Your guide confirms the final quotation before your booking is locked in.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
