export function TourItinerary({ itineraries }) {
  if (!itineraries || itineraries.length === 0) return null;
  return (
    <section className="my-12">
      <h2 className="text-2xl font-display text-forest-700 mb-6">Itinerary</h2>
      <ol className="relative border-l-2 border-forest-200 ml-4 space-y-8">
        {itineraries.map((day) => (
          <li key={day.id} className="pl-8 relative">
            <span className="absolute -left-[13px] top-1 flex items-center justify-center w-6 h-6 rounded-full bg-earth-500 text-forest-900 text-xs font-bold">
              {day.dayNumber}
            </span>
            <h3 className="text-lg font-display text-forest-700 mb-1">
              Day {day.dayNumber}: {day.title}
            </h3>
            {day.description && (
              <p className="text-charcoal-500 text-sm leading-relaxed whitespace-pre-line">{day.description}</p>
            )}
            {day.estimatedMinutes && (
              <p className="text-xs text-earth-600 mt-2">⏱ Approx. {Math.round(day.estimatedMinutes / 60)} hours</p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
