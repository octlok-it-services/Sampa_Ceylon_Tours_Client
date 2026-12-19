import { Link } from 'react-router-dom';

export function DestinationCard({ destination }) {
  const d = destination;
  return (
    <Link to={'/destinations/' + d.slug} className="card group flex flex-col">
      <div className="aspect-[4/3] bg-forest-100 flex items-center justify-center text-forest-500 overflow-hidden">
        {d.mainImageUrl ? (
          <img
            src={d.mainImageUrl}
            alt={d.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        ) : (
          <span className="text-sm">{d.region || 'Sri Lanka'}</span>
        )}
      </div>
      <div className="p-6 flex-1 flex flex-col">
        <div className="text-xs text-earth-600 mb-2">
          {d.region || 'Sri Lanka'}
          {d.category && ' · ' + d.category}
        </div>
        <h3 className="text-xl font-display text-forest-700 mb-2">{d.name}</h3>
        {d.shortDescription && (
          <p className="text-sm text-charcoal-500 line-clamp-2">{d.shortDescription}</p>
        )}
        <div className="mt-auto pt-4 text-sm text-forest-600 group-hover:underline">
          Explore →
        </div>
      </div>
    </Link>
  );
}
