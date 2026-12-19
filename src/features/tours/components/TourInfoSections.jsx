function InfoCard({ icon, title, children, accent }) {
  if (!children) return null;
  return (
    <div className={'p-5 rounded-xl border ' + (accent || 'bg-cream-50 border-cream-200')}>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xl">{icon}</span>
        <h3 className="font-display text-forest-700 text-lg">{title}</h3>
      </div>
      <div className="text-sm text-charcoal-500 whitespace-pre-line leading-relaxed">{children}</div>
    </div>
  );
}

export function TourInfoSections({ tour }) {
  const any = tour.physicalRequirements || tour.importantInfo || tour.safetyRequirements || tour.transportationInfo || tour.difficulty;
  if (!any) return null;
  return (
    <section className="my-12">
      <h2 className="text-2xl font-display text-forest-700 mb-6">Good to Know</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tour.difficulty && (
          <InfoCard icon="⛰" title="Physical Difficulty">
            {tour.difficulty}
            {tour.physicalRequirements && '\n\n' + tour.physicalRequirements}
          </InfoCard>
        )}
        <InfoCard icon="ℹ" title="Important Information" accent="bg-earth-200/40 border-earth-300">
          {tour.importantInfo}
        </InfoCard>
        <InfoCard icon="🛡" title="Safety Requirements" accent="bg-red-50 border-red-100">
          {tour.safetyRequirements}
        </InfoCard>
        <InfoCard icon="🚐" title="Transportation">
          {tour.transportationInfo}
        </InfoCard>
      </div>
    </section>
  );
}
