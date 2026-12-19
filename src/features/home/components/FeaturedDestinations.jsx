import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../../../config/api.js';
import { Spinner } from '../../../components/ui/Spinner.jsx';

export function FeaturedDestinations() {
  const q = useQuery({
    queryKey: ['destinations', 'featured'],
    queryFn: async () => {
      const r = await api.get('/public/destinations', { params: { featured: 'true', limit: 6 } });
      return r.data.data;
    },
  });

  if (q.isLoading) return <Spinner />;
  const items = q.data || [];
  if (items.length === 0) return null;

  return (
    <section className="py-20 px-4 max-w-7xl mx-auto">
      <div className="text-center mb-12">
        <p className="text-earth-600 uppercase tracking-widest text-xs mb-3">Explore</p>
        <h2 className="text-4xl md:text-5xl font-display text-forest-700">Featured Destinations</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((d) => (
          <Link key={d.id} to={'/destinations/' + d.slug} className="card group">
            <div className="aspect-[4/3] bg-forest-100 flex items-center justify-center text-forest-500 text-sm overflow-hidden">
              {d.mainImageUrl ? (
                <img src={d.mainImageUrl} alt={d.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              ) : (
                <span>{d.name}</span>
              )}
            </div>
            <div className="p-6">
              <h3 className="text-xl font-display text-forest-700 mb-1">{d.name}</h3>
              {d.shortDescription && <p className="text-sm text-charcoal-500 line-clamp-2">{d.shortDescription}</p>}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
