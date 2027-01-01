import { Link } from 'react-router-dom';
import { formatDuration, formatLkr } from '../../../utils/format.js';

export function TourHero({ tour }) {
  const bg = tour.bannerImageUrl || tour.mainImageUrl;
  return (
    <section className="relative bg-forest-800 text-cream-100 overflow-hidden">
      <div className="absolute inset-0 opacity-30">
        {bg ? (
          <img src={bg} alt={tour.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-forest-700 to-forest-900" />
        )}
      </div>
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28">
        <Link to="/tours" className="text-cream-300 hover:text-white text-sm mb-6 inline-block">← All tours</Link>
        <h1 className="text-4xl md:text-6xl font-display mb-4 max-w-3xl text-cream-50">{tour.title}</h1>
        {tour.shortDescription && (
          <p className="text-lg md:text-xl text-cream-200 max-w-2xl mb-8">{tour.shortDescription}</p>
        )}
        <div className="flex flex-wrap gap-4 text-sm">
          {tour.startingLocation && (
            <span className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-forest-900/60 backdrop-blur">
              📍 Starts in {tour.startingLocation}
            </span>
          )}
          <span className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-forest-900/60 backdrop-blur">
            🕒 {formatDuration(tour.durationDays)}
          </span>
          {tour.difficulty && (
            <span className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-forest-900/60 backdrop-blur">
              ⛰ {tour.difficulty}
            </span>
          )}
          {tour.estimatedPriceLkr && (
            <span className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-earth-500 text-forest-900 font-medium">
              From {'$' + Number(tour.estimatedPriceLkr).toLocaleString()}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
