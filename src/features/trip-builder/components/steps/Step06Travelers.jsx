import { useTripBuilder } from '../../hooks/useTripBuilder.js';

function Counter({ label, hint, value, min, max, onChange }) {
  return (
    <div className="flex items-center justify-between p-4 rounded-xl border border-cream-200 bg-white">
      <div>
        <div className="font-medium text-charcoal-700">{label}</div>
        {hint && <div className="text-xs text-charcoal-400 mt-0.5">{hint}</div>}
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          className="w-9 h-9 rounded-full border border-cream-300 text-charcoal-600 hover:bg-cream-50 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          −
        </button>
        <span className="w-8 text-center font-medium text-forest-700">{value}</span>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          className="w-9 h-9 rounded-full border border-cream-300 text-charcoal-600 hover:bg-cream-50 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          +
        </button>
      </div>
    </div>
  );
}

export default function Step06Travelers() {
  const { data, updateField } = useTripBuilder();
  const total = (Number(data.adults) || 0) + (Number(data.children) || 0) + (Number(data.infants) || 0);

  return (
    <div className="bg-white rounded-2xl border border-cream-200 p-6 sm:p-8">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-cream-200 px-3 py-1 text-[10px] font-display font-semibold uppercase tracking-[0.22em] text-[#A67C2E] mb-3"><span className="w-1.5 h-1.5 rounded-full bg-earth-500" />Step 4 of 8</p>
      <h2 className="text-2xl font-display text-forest-700 mb-2">Who's traveling?</h2>
      <p className="text-sm text-charcoal-500 mb-6">Tell us how many travelers are in your group.</p>

      <div className="space-y-3">
        <Counter
          label="Adults"
          hint="Age 12 and above"
          value={Number(data.adults) || 1}
          min={1}
          max={20}
          onChange={(v) => updateField('adults', v)}
        />
        <Counter
          label="Children"
          hint="Age 2–11"
          value={Number(data.children) || 0}
          min={0}
          max={10}
          onChange={(v) => updateField('children', v)}
        />
        <Counter
          label="Infants"
          hint="Under 2 years"
          value={Number(data.infants) || 0}
          min={0}
          max={5}
          onChange={(v) => updateField('infants', v)}
        />
      </div>

      <div className="mt-5 p-4 rounded-xl bg-forest-50 text-sm text-forest-700">
        Total travelers: <span className="font-semibold">{total}</span>
      </div>
    </div>
  );
}
