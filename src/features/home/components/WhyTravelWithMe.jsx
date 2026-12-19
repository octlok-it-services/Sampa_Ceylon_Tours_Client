const FEATURES = [
  { title: 'Personalized Experiences', desc: 'Every itinerary is designed around your interests, pace, and budget.', icon: '✦' },
  { title: 'Flexible Itineraries', desc: 'Change plans on the go. Your guide adapts to your travel style.', icon: '◈' },
  { title: 'Local Knowledge', desc: 'Hidden viewpoints, family-run kitchens, and stories you won\'t find in guidebooks.', icon: '⛰' },
  { title: 'Private Tours', desc: 'Exclusive experiences — just you, your travel companions, and your guide.', icon: '◐' },
  { title: 'Friendly Communication', desc: 'Direct contact with your guide before, during, and after your trip.', icon: '✉' },
  { title: 'Licensed & Insured', desc: 'Fully registered with the SLTDA and committed to safety and comfort.', icon: '⛊' },
];

export function WhyTravelWithMe() {
  return (
    <section className="py-20 px-4 bg-cream-50">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <p className="text-earth-600 uppercase tracking-widest text-xs mb-3">Why</p>
          <h2 className="text-4xl md:text-5xl font-display text-forest-700">Why Travel With Me</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f) => (
            <div key={f.title} className="bg-white p-6 rounded-2xl shadow-sm hover:shadow-md transition">
              <div className="text-3xl text-earth-500 mb-3">{f.icon}</div>
              <h3 className="text-lg font-display text-forest-700 mb-2">{f.title}</h3>
              <p className="text-sm text-charcoal-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
