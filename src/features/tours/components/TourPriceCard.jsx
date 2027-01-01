import { Link } from 'react-router-dom';
import { formatLkr, formatDuration } from '../../../utils/format.js';

export function TourPriceCard({ tour }) {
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
      <Link
        to={'/trip-builder?from_tour=' + tour.slug}
        className="btn-primary w-full"
      >
        Request This Tour
      </Link>
      <p className="text-xs text-charcoal-400 text-center mt-3 leading-relaxed">
        No commitment — you'll receive a final quotation before anything is confirmed.
      </p>
    </div>
  );
}
