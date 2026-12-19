import { useTripBuilder } from '../../hooks/useTripBuilder.js';

const OPTIONS = [
  { value: 'private_tour', label: 'Private Tour', desc: 'Just your group, no strangers' },
  { value: 'photography_focused', label: 'Photography Focused', desc: 'Best lighting, viewpoints and stops' },
  { value: 'relaxed_pace', label: 'Relaxed Pace', desc: 'Slower schedule, more breaks' },
  { value: 'adventure_focused', label: 'Adventure', desc: 'Hiking, treks, active experiences' },
  { value: 'cultural', label: 'Cultural', desc: 'Temples, traditions, local life' },
  { value: 'family_friendly', label: 'Family Friendly', desc: 'Kid-appropriate stops and pacing' },
  { value: 'food_experiences', label: 'Food Experiences', desc: 'Local cuisine, markets, cooking' },
];

export default function Step07Preferences() {
  const { data, toggleArrayValue } = useTripBuilder();

  return (
    <div className="bg-white rounded-2xl border border-cream-200 p-6 sm:p-8">
      <div className="flex items-start justify-between gap-4 mb-2">
        <div>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-cream-200 px-3 py-1 text-[10px] font-display font-semibold uppercase tracking-[0.22em] text-[#A67C2E] mb-3"><span className="w-1.5 h-1.5 rounded-full bg-earth-500" />Step 5 of 8</p>
      <h2 className="text-2xl font-display text-forest-700">Any preferences?</h2>
          <p className="text-sm text-charcoal-500 mt-1">Optional — helps your guide shape the trip.</p>
        </div>
        <div className="text-sm text-forest-700 font-medium whitespace-nowrap">
          {data.preferences.length} selected
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
        {OPTIONS.map((o) => {
          const selected = data.preferences.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              onClick={() => toggleArrayValue('preferences', o.value)}
              className={
                'p-4 rounded-xl border-2 text-left transition ' +
                (selected ? 'border-forest-700 bg-forest-50' : 'border-cream-200 hover:border-forest-300')
              }
            >
              <div className="flex items-start gap-3">
                <span
                  className={
                    'flex-shrink-0 w-5 h-5 mt-0.5 rounded-md border-2 flex items-center justify-center text-xs ' +
                    (selected ? 'border-forest-700 bg-forest-700 text-white' : 'border-cream-300')
                  }
                >
                  {selected ? '✓' : ''}
                </span>
                <div>
                  <div className={'font-medium ' + (selected ? 'text-forest-700' : 'text-charcoal-700')}>{o.label}</div>
                  <div className="text-xs text-charcoal-400 mt-0.5">{o.desc}</div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
