import { useTripBuilder } from '../../hooks/useTripBuilder.js';

const OPTIONS = [1, 2, 3, 4, 5, 7, 10];

export default function Step03Duration() {
  const { data, updateField } = useTripBuilder();
  const isCustom = !OPTIONS.includes(Number(data.durationDays));

  return (
    <div className="bg-white rounded-2xl border border-cream-200 p-6 sm:p-8">
      <h2 className="text-2xl font-display text-forest-700 mb-2">How long is your trip?</h2>
      <p className="text-sm text-charcoal-500 mb-6">Pick a preset duration, or enter your own.</p>

      <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 mb-6">
        {OPTIONS.map((n) => {
          const selected = Number(data.durationDays) === n;
          return (
            <button
              key={n}
              type="button"
              onClick={() => updateField('durationDays', n)}
              className={
                'py-4 rounded-xl border-2 transition text-center ' +
                (selected ? 'border-forest-700 bg-forest-50 text-forest-700' : 'border-cream-200 hover:border-forest-300 text-charcoal-600')
              }
            >
              <div className="text-2xl font-display">{n}</div>
              <div className="text-[10px] uppercase tracking-wider">day{n === 1 ? '' : 's'}</div>
            </button>
          );
        })}
      </div>

      <div className="max-w-xs">
        <label className="text-sm text-charcoal-500 mb-2 block">Or enter a custom duration</label>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min="1"
            max="30"
            value={isCustom ? data.durationDays : ''}
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              updateField('durationDays', isNaN(v) ? 1 : Math.max(1, Math.min(30, v)));
            }}
            placeholder="Days"
            className="input-base w-24"
          />
          <span className="text-sm text-charcoal-400">days</span>
        </div>
      </div>
    </div>
  );
}
