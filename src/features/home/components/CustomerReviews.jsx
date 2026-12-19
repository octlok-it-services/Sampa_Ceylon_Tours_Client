import { useQuery } from '@tanstack/react-query';
import { api } from '../../../config/api.js';
import { Spinner } from '../../../components/ui/Spinner.jsx';

export function CustomerReviews() {
  const q = useQuery({
    queryKey: ['reviews', 'featured'],
    queryFn: async () => {
      const r = await api.get('/public/reviews', { params: { featured: 'true' } });
      return r.data.data;
    },
  });

  if (q.isLoading) return <Spinner />;
  const items = q.data || [];
  if (items.length === 0) return null;

  return (
    <section className="py-20 px-4 max-w-7xl mx-auto">
      <div className="text-center mb-12">
        <p className="text-earth-600 uppercase tracking-widest text-xs mb-3">Testimonials</p>
        <h2 className="text-4xl md:text-5xl font-display text-forest-700">What Travelers Say</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {items.slice(0, 3).map((r) => (
          <div key={r.id} className="bg-white p-8 rounded-2xl shadow-sm">
            <div className="text-earth-500 text-2xl mb-3">{'★'.repeat(r.rating)}</div>
            <p className="text-charcoal-500 italic mb-6 leading-relaxed line-clamp-5">"{r.reviewText}"</p>
            <div className="text-sm">
              <div className="font-medium text-forest-700">{r.customerName}</div>
              {r.customerCountry && <div className="text-charcoal-400">{r.customerCountry}</div>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
