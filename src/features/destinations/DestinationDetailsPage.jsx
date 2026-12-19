import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../config/api.js';
import { Seo } from '../../components/common/Seo.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';
import { formatLkr } from '../../utils/format.js';

export default function DestinationDetailsPage() {
  const { slug } = useParams();
  const destQ = useQuery({
    queryKey: ['destination', slug],
    queryFn: async () => (await api.get('/public/destinations/' + slug)).data.data,
  });
  const toursQ = useQuery({
    queryKey: ['destination', slug, 'tours'],
    queryFn: async () => (await api.get('/public/tours', { params: { destination: slug } })).data.data,
    enabled: !!slug,
  });

  if (destQ.isLoading) return <Spinner />;
  if (destQ.isError || !destQ.data) {
    return (
      <div className="max-w-3xl mx-auto py-24 px-4 text-center">
        <h1 className="text-3xl font-display text-forest-700 mb-4">Destination not found</h1>
        <Link to="/destinations" className="btn-primary">Browse all destinations</Link>
      </div>
    );
  }

  const d = destQ.data;
  const addToTrip = () => {
    try {
      const KEY = 'sltg.tripBuilder.data';
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { saved = {}; }
      const ids = Array.isArray(saved.destinationIds) ? saved.destinationIds : [];
      if (!ids.includes(d.id)) ids.push(d.id);
      localStorage.setItem(KEY, JSON.stringify({ ...saved, destinationIds: ids }));
      localStorage.setItem('sltg.tripBuilder.step', '1');
      localStorage.setItem('sltg.tripBuilder.focus', String(d.id));
    } catch { /* storage unavailable — the link still opens the builder */ }
  };

  const destSchema = {
    '@context': 'https://schema.org',
    '@type': 'TouristAttraction',
    name: d.name,
    description: d.shortDescription || (d.description ? d.description.slice(0, 160) : ''),
    image: d.mainImageUrl || undefined,
    address: {
      '@type': 'PostalAddress',
      addressRegion: d.region || undefined,
      addressCountry: 'LK',
    },
    geo: d.latitude && d.longitude ? {
      '@type': 'GeoCoordinates',
      latitude: d.latitude,
      longitude: d.longitude,
    } : undefined,
  };
  const bg = d.mainImageUrl;
  const relatedTours = toursQ.data || [];
  const images = d.images || [];

  return (
    <div>
      <Seo
        title={d.name}
        description={d.shortDescription || (d.description ? d.description.slice(0, 160) : undefined)}
        image={d.mainImageUrl}
        schema={destSchema}
      />
      <section className="relative bg-forest-800 text-cream-100 overflow-hidden">
        <div className="absolute inset-0 opacity-30">
          {bg ? (
            <img src={bg} alt={d.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-forest-700 to-forest-900" />
          )}
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28">
          <Link to="/destinations" className="text-cream-300 hover:text-white text-sm mb-6 inline-block">← All destinations</Link>
          <h1 className="text-4xl md:text-6xl font-display mb-4 text-cream-50">{d.name}</h1>
          {d.shortDescription && (
            <p className="text-lg md:text-xl text-cream-200 max-w-2xl mb-8">{d.shortDescription}</p>
          )}
          <div className="flex flex-wrap gap-3 text-sm">
            {d.region && (
              <span className="px-3 py-1.5 rounded-full bg-forest-900/60 backdrop-blur">{d.region}</span>
            )}
            {d.category && (
              <span className="px-3 py-1.5 rounded-full bg-forest-900/60 backdrop-blur">{d.category}</span>
            )}
            {d.difficulty && (
              <span className="px-3 py-1.5 rounded-full bg-forest-900/60 backdrop-blur">Difficulty: {d.difficulty}</span>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          <div className="lg:col-span-2">
            {d.description && (
              <section className="mb-10">
                <h2 className="text-2xl font-display text-forest-700 mb-4">About this place</h2>
                <p className="text-charcoal-500 leading-relaxed whitespace-pre-line">{d.description}</p>
              </section>
            )}
            {images.length > 0 && (
              <section className="mb-10">
                <h2 className="text-2xl font-display text-forest-700 mb-4">Gallery</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {images.map((img) => (
                    <div key={img.id} className="aspect-[4/3] bg-forest-100 rounded-xl overflow-hidden">
                      <img src={img.imageUrl} alt={img.altText || img.caption || d.name} className="w-full h-full object-cover" loading="lazy" />
                    </div>
                  ))}
                </div>
              </section>
            )}
            {d.travelNotes && (
              <section className="mb-10 p-5 rounded-xl bg-earth-200/40 border border-earth-300">
                <h3 className="font-display text-forest-700 text-lg mb-2">Travel Notes</h3>
                <p className="text-sm text-charcoal-600 whitespace-pre-line">{d.travelNotes}</p>
              </section>
            )}
            {d.recommendedActivities && d.recommendedActivities.length > 0 && (
              <section className="mb-10">
                <h3 className="text-sm uppercase tracking-wider text-earth-600 mb-3">Recommended Activities</h3>
                <div className="flex flex-wrap gap-2">
                  {d.recommendedActivities.map((a, i) => (
                    <span key={i} className="px-4 py-1.5 rounded-full bg-cream-200 text-charcoal-600 text-sm">{a}</span>
                  ))}
                </div>
              </section>
            )}
            {relatedTours.length > 0 && (
              <section className="mb-10">
                <h2 className="text-2xl font-display text-forest-700 mb-4">Tours including {d.name}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {relatedTours.map((t) => (
                    <Link key={t.id} to={'/tours/' + t.slug} className="card p-5 group">
                      <h4 className="font-display text-lg text-forest-700 mb-1 group-hover:underline">{t.title}</h4>
                      <p className="text-xs text-charcoal-400 mb-2">{t.durationDays} day{t.durationDays === 1 ? '' : 's'}{t.difficulty ? ' · ' + t.difficulty : ''}</p>
                      {t.shortDescription && <p className="text-sm text-charcoal-500 line-clamp-2">{t.shortDescription}</p>}
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="lg:col-span-1">
            <div className="sticky top-24 bg-white rounded-2xl border border-cream-200 shadow-lg p-6 space-y-4">
              <h3 className="font-display text-forest-700 text-lg">Key Information</h3>
              {d.estimatedVisitMinutes && (
                <div className="flex justify-between text-sm">
                  <span className="text-charcoal-400">Suggested visit</span>
                  <span className="font-medium text-forest-700">{Math.round(d.estimatedVisitMinutes / 60)}h</span>
                </div>
              )}
              {d.openingHours && (
                <div className="flex justify-between text-sm">
                  <span className="text-charcoal-400">Hours</span>
                  <span className="font-medium text-forest-700 text-right">{d.openingHours}</span>
                </div>
              )}
              {d.entranceFeeLkr !== null && d.entranceFeeLkr !== undefined && (
                <div className="flex justify-between text-sm">
                  <span className="text-charcoal-400">Entrance</span>
                  <span className="font-medium text-forest-700">{d.entranceFeeLkr > 0 ? formatLkr(d.entranceFeeLkr) : 'Free'}</span>
                </div>
              )}
              {d.entranceFeeNotes && <p className="text-xs text-charcoal-400">{d.entranceFeeNotes}</p>}
              {d.latitude && d.longitude && (
                <div className="pt-4 border-t border-cream-200">
                  <a
                    href={'https://www.google.com/maps?q=' + d.latitude + ',' + d.longitude}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary w-full text-sm"
                  >
                    View on map →
                  </a>
                </div>
              )}
              <Link to="/trip-builder" className="btn-primary w-full" onClick={addToTrip}>
                Add to My Trip
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
