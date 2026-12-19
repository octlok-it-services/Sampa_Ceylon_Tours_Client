import { STEP_LABELS } from '../../utils/validation.js';

export default function PlaceholderStep({ step }) {
  return (
    <div className="bg-white rounded-2xl border border-cream-200 p-8 text-center">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-cream-200 text-2xl mb-4">🚧</div>
      <h2 className="text-2xl font-display text-forest-700 mb-2">
        Step {step}: {STEP_LABELS[step - 1]}
      </h2>
      <p className="text-sm text-charcoal-500 max-w-md mx-auto">
        This step will be built in the next update. The first 5 steps are fully functional — use them to test the wizard
        flow and live pricing preview.
      </p>
    </div>
  );
}
