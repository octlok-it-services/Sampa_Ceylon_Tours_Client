import { Link } from 'react-router-dom';

export function TourTags({ destinations, activities }) {
  const hasDests = destinations && destinations.length > 0;
  const hasActs = activities && activities.length > 0;
  if (!hasDests && !hasActs) return null;
  return (
    <section className="my-8 flex flex-col gap-6">
      {hasDests && (
        <div>
          <h3 className="text-sm uppercase tracking-wider text-earth-600 mb-3">Destinations</h3>
          <div className="flex flex-wrap gap-2">
            {destinations.map((d) => (
              <Link
                key={d.id}
                to={'/destinations/' + d.slug}
                className="px-4 py-1.5 rounded-full bg-forest-50 text-forest-700 text-sm hover:bg-forest-100 transition"
              >
                {d.name}
              </Link>
            ))}
          </div>
        </div>
      )}
      {hasActs && (
        <div>
          <h3 className="text-sm uppercase tracking-wider text-earth-600 mb-3">Activities</h3>
          <div className="flex flex-wrap gap-2">
            {activities.map((a) => (
              <span key={a.id} className="px-4 py-1.5 rounded-full bg-cream-200 text-charcoal-600 text-sm">
                {a.name}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
