import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../../config/api.js';
import { Seo } from '../../components/common/Seo.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';
import { Input } from '../../components/ui/Input.jsx';

export default function ToursPage() {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('sort_order');

  const q = useQuery({
    queryKey: ['tours', search, sort],
    queryFn: async () => {
      const params = { sort };
      if (search) params.search = search;
      const r = await api.get('/public/tours', { params });
      return r.data;
    },
  });

  const tours = (q.data && q.data.data) || [];

  return (
    <div>
      <Seo
        title="Tours & Experiences"
        description="Handpicked private tours and experiences across Sri Lanka — from Kandy city walks to Sigiriya climbs and Knuckles hikes."
      />
      <section className="py-16 px-4 bg-cream-50 border-b border-cream-200">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-5xl font-display text-forest-700 mb-3">Tours &amp; Experiences</h1>
          <p className="text-lg text-charcoal-500 max-w-2xl">
            Handpicked tours and experiences from Kandy and beyond — each led by your private local guide.
          </p>
        </div>
      </section>

      <section className="py-10 px-4 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="md:col-span-2">
            <Input
              placeholder="Search tours by name…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="input-base"
          >
            <option value="sort_order">Default</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="duration_asc">Duration: short to long</option>
            <option value="duration_desc">Duration: long to short</option>
            <option value="newest">Newest</option>
          </select>
        </div>

        {q.isLoading && <Spinner />}

        {!q.isLoading && tours.length === 0 && (
          <div className="text-center py-16 text-charcoal-400">No tours match your search.</div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tours.map((t) => (
            <Link key={t.id} to={'/tours/' + t.slug} className="card group flex flex-col">
              <div className="aspect-[4/3] bg-forest-100 flex items-center justify-center text-forest-500 overflow-hidden">
                {t.mainImageUrl ? (
                  <img src={t.mainImageUrl} alt={t.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                ) : (
                  <span className="text-sm">{t.durationDays + ' day' + (t.durationDays === 1 ? '' : 's')}</span>
                )}
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <div className="text-xs text-earth-600 mb-2">
                  {t.startingLocation || 'Kandy'} · {t.durationDays + ' day' + (t.durationDays === 1 ? '' : 's')}
                  {t.difficulty && ' · ' + t.difficulty}
                </div>
                <h3 className="text-xl font-display text-forest-700 mb-2">{t.title}</h3>
                {t.shortDescription && <p className="text-sm text-charcoal-500 mb-4 line-clamp-2">{t.shortDescription}</p>}
                <div className="mt-auto flex items-center justify-between">
                  {t.estimatedPriceLkr ? (
                    <span className="text-forest-700 font-semibold">From LKR {t.estimatedPriceLkr.toLocaleString()}</span>
                  ) : <span />}
                  <span className="text-sm text-forest-600 group-hover:underline">View details →</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
