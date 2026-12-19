import { Link } from 'react-router-dom';

export function FinalCTA() {
  return (
    <section className="py-20 px-4 bg-gradient-to-br from-forest-700 to-forest-900 text-cream-100">
      <div className="max-w-3xl mx-auto text-center">
        <h2 className="text-4xl md:text-5xl font-display mb-6 text-cream-50">
          Ready to plan your Sri Lankan adventure?
        </h2>
        <p className="text-lg md:text-xl text-cream-200 mb-10 max-w-2xl mx-auto">
          Build your own personalized itinerary in minutes. No commitment — you\'ll receive a final quotation from your guide before anything is confirmed.
        </p>
        <div className="flex justify-center gap-3 flex-wrap">
          <Link to="/trip-builder" className="btn-primary !bg-earth-500 !text-forest-900 hover:!bg-earth-400 !px-8 !py-4 !text-base">
            Start Building →
          </Link>
          <Link to="/tours" className="btn-secondary !border-cream-200 !text-cream-100 hover:!bg-forest-700 !px-8 !py-4 !text-base">
            Browse Tours
          </Link>
        </div>
      </div>
    </section>
  );
}
