import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTripBuilder } from '../hooks/useTripBuilder.js';
import { Button } from '../../../components/ui/Button.jsx';
import { STEP_LABELS, TOTAL_STEPS, stepHint } from '../utils/validation.js';
import { useAuth } from '../../auth/hooks/useAuth.js';

export function TripBuilderNav() {
  const navigate = useNavigate();
  const { user, setSession } = useAuth();
  const { currentStep, nextStep, prevStep, canProceed, submitting, submit, reset, data } = useTripBuilder();
  const [localError, setLocalError] = useState('');

  const canGo = canProceed(currentStep);
  const hint = stepHint(currentStep, data);
  const isLast = currentStep === TOTAL_STEPS;

  async function onNext() {
    if (!isLast) {
      nextStep();
      return;
    }
    setLocalError('');
    try {
      const result = await submit();
      reset();
      if (result.accountSession) {
        setSession(result.accountSession.user, result.accountSession.accessToken);
        navigate('/my-account', { replace: true });
      } else if (user && user.role === 'customer') {
        navigate('/my-account', { replace: true });
      } else {
        navigate('/booking/' + result.bookingReference + '/confirmed', { replace: true });
      }
    } catch (err) {
      const msg =
        (err.response && err.response.data && err.response.data.error && err.response.data.error.message) ||
        'Submission failed. Please check your details and try again.';
      setLocalError(msg);
    }
  }

  return (
    <div className="mt-8 space-y-4">
      {localError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{localError}</div>
      )}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-cream-200 pt-6">
        <div className="text-sm text-charcoal-400 order-2 sm:order-1">
          {!canGo && hint ? <span className="text-earth-600">{hint}</span> : null}
          {canGo && isLast ? <span className="text-charcoal-400">Submitting creates a booking request — no charge yet.</span> : null}
        </div>
        <div className="flex gap-3 order-1 sm:order-2 w-full sm:w-auto">
          <Button
            type="button"
            variant="secondary"
            onClick={prevStep}
            disabled={currentStep === 1 || submitting}
            className="!py-2.5 flex-1 sm:flex-initial"
          >
            Back
          </Button>
          <Button
            type="button"
            onClick={onNext}
            disabled={!canGo || submitting}
            loading={submitting}
            className="!py-2.5 flex-1 sm:flex-initial"
          >
            {isLast ? 'Submit Request' : 'Next: ' + STEP_LABELS[currentStep]}
          </Button>
        </div>
      </div>
    </div>
  );
}
