import { useTripBuilder } from '../hooks/useTripBuilder.js';
import { STEP_LABELS, TOTAL_STEPS } from '../utils/validation.js';

export function TripBuilderStepper() {
  const { currentStep, goToStep } = useTripBuilder();
  return (
    <div className="bg-white rounded-2xl border border-cream-200 p-4 sm:p-6 mb-6">
      <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1 sm:pb-0">
        {STEP_LABELS.map((label, i) => {
          const n = i + 1;
          const isDone = n < currentStep;
          const isCurrent = n === currentStep;
          const clickable = n <= currentStep;
          return (
            <div key={n} className="flex items-center flex-shrink-0">
              <button
                type="button"
                onClick={() => clickable && goToStep(n)}
                disabled={!clickable}
                className={'flex flex-col items-center gap-1.5 px-1 ' + (clickable ? 'cursor-pointer' : 'cursor-default')}
              >
                <span
                  className={
                    'flex items-center justify-center w-8 h-8 rounded-full text-xs font-semibold transition ' +
                    (isCurrent ? 'bg-forest-700 text-white' :
                     isDone ? 'bg-earth-500 text-forest-900' :
                     'bg-cream-200 text-charcoal-400')
                  }
                >
                  {isDone ? '✓' : n}
                </span>
                <span className={
                  'text-[10px] sm:text-xs whitespace-nowrap ' +
                  (isCurrent ? 'text-forest-700 font-medium' : 'text-charcoal-400')
                }>
                  {label}
                </span>
              </button>
              {n < TOTAL_STEPS && (
                <div className={'h-0.5 w-4 sm:w-8 mx-1 ' + (n < currentStep ? 'bg-earth-500' : 'bg-cream-200')} />
              )}
            </div>
          );
        })}
      </div>
      <div className="sm:hidden mt-3 text-center text-xs text-charcoal-400">
        Step {currentStep} of {TOTAL_STEPS}
      </div>
    </div>
  );
}
