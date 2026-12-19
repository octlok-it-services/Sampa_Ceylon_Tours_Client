import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../../../config/api.js';
import { Spinner } from '../../../components/ui/Spinner.jsx';

export function PopularExperiences() {
  const q = useQuery({
    queryKey: ['tours', 'featured'],
    queryFn: async () => {
      const r = await api.get('/public/tours', { params: { featured: 'true', limit: 3 } });
      return r.data.data;
    },
  });

  if (q.isLoading) return <Spinner />;
  const items = q.data || [];
  if (items.length === 0) return null;

  return (
    <section className="py-20 px-4 bg-forest-800 text-cream-100">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <p className="text-earth-300 uppercase tracking-widest text-xs mb-3">Experience</p>
          <h2 className="text-4xl md:text-5xl font-display text-cream-50">Popular Tours</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {items.map((t) => (
            <Link key={t.id} to={'/tours/' + t.slug} className="group bg-forest-900 rounded-2xl overflow-hidden hover:ring-2 hover:ring-earth-400 transition">
              <div className="aspect-[4/3] bg-forest-700 flex items-center justify-center text-cream-300 text-sm overflow-hidden">
                {t.mainImageUrl ? (
                  <img src={t.mainImageUrl} alt={t.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                ) : (
                  <span>{t.durationDays + ' day' + (t.durationDays === 1 ? '' : 's')}</span>
                )}
              </div>
              <div className="p-6">
                <div className="text-xs text-earth-300 mb-2">
                  {t.durationDays + ' day' + (t.durationDays === 1 ? '' : 's')}
                  {t.difficulty && <span> · {t.difficulty}</span>}
                </div>
                <h3 className="text-xl font-display text-cream-50 mb-2">{t.title}</h3>
                {t.shortDescription && <p className="text-sm text-cream-300 line-clamp-2">{t.shortDescription}</p>}
                {t.estimatedPriceLkr && (
                  <div className="mt-4 text-earth-300 font-medium">From LKR {t.estimatedPriceLkr.toLocaleString()}</div>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
