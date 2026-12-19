import { useEffect, useRef } from 'react';
import { TripBuilderProvider } from './context/TripBuilderContext.jsx';
import { useAuth } from '../auth/hooks/useAuth.js';
import { useTripBuilder } from './hooks/useTripBuilder.js';
import { TripBuilderStepper } from './components/TripBuilderStepper.jsx';
import { TripBuilderNav } from './components/TripBuilderNav.jsx';
import { TripSummarySidebar } from './components/TripSummarySidebar.jsx';
import TripMap from './components/TripMap.jsx';
import TripHeroBanner from './components/TripHeroBanner';
import { Seo } from '../../components/common/Seo.jsx';
import Step01 from './components/steps/Step01StartDestinations.jsx';
import Step04 from './components/steps/Step04Activities.jsx';
import Step05 from './components/steps/Step05Transportation.jsx';
import Step06 from './components/steps/Step06Travelers.jsx';
import Step07 from './components/steps/Step07Preferences.jsx';
import Step08 from './components/steps/Step08Budget.jsx';
import Step09 from './components/steps/Step09CustomerInfo.jsx';
import Step10 from './components/steps/Step10ReviewItinerary.jsx';

const STEPS = [Step01, Step04, Step05, Step06, Step07, Step08, Step09, Step10];

function WizardInner() {
  const { currentStep, data, updateField } = useTripBuilder();
  const { user } = useAuth();
  const prefilled = useRef(false);
  useEffect(function () {
    if (prefilled.current || !user || user.role !== 'customer') return;
    prefilled.current = true;
    if (!data.customerName && user.fullName) updateField('customerName', user.fullName);
    if (!data.customerEmail && user.email) updateField('customerEmail', user.email);
    if (!data.customerPhone && user.phone) updateField('customerPhone', user.phone);
    if (!data.customerCountry && user.country) updateField('customerCountry', user.country);
  }, [user]); // prefill contact details for signed-in tourists
  const StepComponent = STEPS[currentStep - 1];
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <TripHeroBanner />
      <Seo
        title="Smart Trip Builder"
        description="Design your personalized Sri Lankan itinerary in 8 simple steps. Get an instant cost estimate — no commitment."
      />
      <div className="mb-8">
        <h1 className="text-3xl md:text-4xl font-display text-forest-700 mb-2">Plan Your Trip</h1>
        <p className="text-charcoal-500">Answer a few questions and get an instant personalized estimate.</p>
      </div>
      <TripBuilderStepper />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <StepComponent />
          <TripBuilderNav />
        </div>
        <aside className="lg:col-span-1">
          <TripSummarySidebar />
        </aside>
      </div>
                    {(currentStep === 1 || currentStep === 8) && (
                      <div className="mt-6">
                        <TripMap />
                      </div>
                    )}
    </div>
  );
}

export default function TripBuilderPage() {
  return (
    <TripBuilderProvider>
      <WizardInner />
    </TripBuilderProvider>
  );
}
