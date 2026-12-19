import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../config/api.js';
import { Seo } from '../../components/common/Seo.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';
import { TourHero } from './components/TourHero.jsx';
import { TourGallery } from './components/TourGallery.jsx';
import { TourTags } from './components/TourTags.jsx';
import { TourItinerary } from './components/TourItinerary.jsx';
import { TourInclusionsExclusions } from './components/TourInclusionsExclusions.jsx';
import { TourInfoSections } from './components/TourInfoSections.jsx';
import { TourFAQ } from './components/TourFAQ.jsx';
import { TourPriceCard } from './components/TourPriceCard.jsx';

export default function TourDetailsPage() {
  const { slug } = useParams();
  const q = useQuery({
    queryKey: ['tour', slug],
    queryFn: async () => (await api.get('/public/tours/' + slug)).data.data,
  });

  if (q.isLoading) return <Spinner />;
  if (q.isError || !q.data) {
    return (
      <div className="max-w-3xl mx-auto py-24 px-4 text-center">
        <h1 className="text-3xl font-display text-forest-700 mb-4">Tour not found</h1>
        <p className="text-charcoal-500 mb-8">The tour you're looking for doesn't exist or has been removed.</p>
        <Link to="/tours" className="btn-primary">Browse all tours</Link>
      </div>
    );
  }

  const tour = q.data;

  const tourSchema = {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: tour.title,
    description: tour.shortDescription || tour.description || '',
    image: tour.mainImageUrl || undefined,
    touristType: 'Adventure travelers',
    itinerary: (tour.itineraries || []).map((d) => ({
      '@type': 'TouristAttraction',
      name: d.title,
    })),
    offers: tour.estimatedPriceLkr ? {
      '@type': 'Offer',
      price: tour.estimatedPriceLkr,
      priceCurrency: 'LKR',
    } : undefined,
  };

  return (
    <div>
      <Seo
        title={tour.title}
        description={tour.shortDescription || (tour.description ? tour.description.slice(0, 160) : undefined)}
        image={tour.mainImageUrl}
        type="article"
        schema={tourSchema}
      />
      <TourHero tour={tour} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          <div className="lg:col-span-2">
            {tour.description && (
              <section className="mb-8">
                <h2 className="text-2xl font-display text-forest-700 mb-4">Overview</h2>
                <p className="text-charcoal-500 leading-relaxed whitespace-pre-line">{tour.description}</p>
              </section>
            )}
            <TourTags destinations={tour.destinations} activities={tour.activities} />
            <TourItinerary itineraries={tour.itineraries} />
            <TourInclusionsExclusions inclusions={tour.inclusions} exclusions={tour.exclusions} />
            <TourInfoSections tour={tour} />
            <TourGallery images={tour.images} />
            <TourFAQ faq={tour.faq} />
          </div>
          <aside className="lg:col-span-1">
            <TourPriceCard tour={tour} />
          </aside>
        </div>
      </div>
    </div>
  );
}
