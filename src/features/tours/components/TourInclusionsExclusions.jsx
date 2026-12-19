export function TourInclusionsExclusions({ inclusions, exclusions }) {
  if ((!inclusions || inclusions.length === 0) && (!exclusions || exclusions.length === 0)) return null;
  return (
    <section className="my-12 grid grid-cols-1 md:grid-cols-2 gap-8">
      {inclusions && inclusions.length > 0 && (
        <div>
          <h2 className="text-2xl font-display text-forest-700 mb-4">What's Included</h2>
          <ul className="space-y-2">
            {inclusions.map((item, i) => (
              <li key={i} className="flex gap-3 text-charcoal-600">
                <span className="text-green-600 flex-shrink-0 mt-0.5">✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {exclusions && exclusions.length > 0 && (
        <div>
          <h2 className="text-2xl font-display text-forest-700 mb-4">Not Included</h2>
          <ul className="space-y-2">
            {exclusions.map((item, i) => (
              <li key={i} className="flex gap-3 text-charcoal-600">
                <span className="text-red-500 flex-shrink-0 mt-0.5">✕</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
