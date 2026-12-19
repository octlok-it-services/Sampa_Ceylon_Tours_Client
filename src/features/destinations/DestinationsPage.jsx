import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../config/api.js';
import { Seo } from '../../components/common/Seo.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';
import { DestinationCard } from './components/DestinationCard.jsx';
import { DestinationFilters } from './components/DestinationFilters.jsx';

export default function DestinationsPage() {
  const [filters, setFilters] = useState({ search: '', region: '', category: '' });

  const q = useQuery({
    queryKey: ['destinations', 'public', filters],
    queryFn: async () => {
      const params = {};
      if (filters.search) params.search = filters.search;
      if (filters.region) params.region = filters.region;
      if (filters.category) params.category = filters.category;
      params.sort = 'name_asc';
      const r = await api.get('/public/destinations', { params });
      return r.data.data;
    },
  });

  const items = q.data || [];

  return (
    <div>
      <Seo
        title="Destinations"
        description="Explore Sri Lanka's iconic landmarks and hidden gems — Kandy, Sigiriya, Dambulla, Ella, Nuwara Eliya and more."
      />
      <section className="py-16 px-4 bg-cream-50 border-b border-cream-200">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-5xl font-display text-forest-700 mb-3">Destinations</h1>
          <p className="text-lg text-charcoal-500 max-w-2xl">
            Discover the iconic landmarks and hidden gems of Sri Lanka.
          </p>
        </div>
      </section>

      <section className="py-10 px-4 max-w-7xl mx-auto">
        <DestinationFilters filters={filters} onChange={setFilters} />

        {q.isLoading && <Spinner />}

        {!q.isLoading && items.length === 0 && (
          <div className="text-center py-16 text-charcoal-400">No destinations match your filters.</div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((d) => <DestinationCard key={d.id} destination={d} />)}
        </div>
      </section>
    </div>
  );
}
