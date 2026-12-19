import { IntroVideo } from '../../components/common/IntroVideo.jsx';
import { Seo } from '../../components/common/Seo.jsx';
import { HeroSection } from './components/HeroSection.jsx';
import { IntroSection } from './components/IntroSection.jsx';
import { FeaturedDestinations } from './components/FeaturedDestinations.jsx';
import { PopularExperiences } from './components/PopularExperiences.jsx';
import { WhyTravelWithMe } from './components/WhyTravelWithMe.jsx';
import { CustomerReviews } from './components/CustomerReviews.jsx';
import { PublicReviewForm } from '../reviews/components/PublicReviewForm.jsx';
import { FinalCTA } from './components/FinalCTA.jsx';

export default function HomePage() {
  return (
    <>
      <IntroVideo />
      <Seo
        title="Discover Sri Lanka Your Way"
        description="Personalized Sri Lankan tours with a licensed local guide based in Kandy. Private tours, custom itineraries, and unforgettable experiences."
        schema={{
          '@context': 'https://schema.org',
          '@type': 'TravelAgency',
          name: 'Sri Lanka Tour Guide',
          description: 'Personalized tours with a licensed local guide in Kandy, Sri Lanka.',
          areaServed: { '@type': 'Country', name: 'Sri Lanka' },
        }}
      />
      <HeroSection />
      <IntroSection />
      <FeaturedDestinations />
      <PopularExperiences />
      <WhyTravelWithMe />
      <CustomerReviews />
      <PublicReviewForm />
      <FinalCTA />
    </>
  );
}
