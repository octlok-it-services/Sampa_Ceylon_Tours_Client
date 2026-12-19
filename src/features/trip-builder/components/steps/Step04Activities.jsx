import { useTripBuilder } from '../../hooks/useTripBuilder.js';

export default function Step04Activities() {
  const { data, toggleArrayValue, activities, lookupsLoading } = useTripBuilder();

  return (
    <div className="bg-white rounded-2xl border border-cream-200 p-6 sm:p-8">
      <div className="flex items-start justify-between gap-4 mb-2">
        <div>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-cream-200 px-3 py-1 text-[10px] font-display font-semibold uppercase tracking-[0.22em] text-[#A67C2E] mb-3"><span className="w-1.5 h-1.5 rounded-full bg-earth-500" />Step 2 of 8</p>
      <h2 className="text-2xl font-display text-forest-700">What would you like to do?</h2>
          <p className="text-sm text-charcoal-500 mt-1">Optional — pick as many as you like.</p>
        </div>
        <div className="text-sm text-forest-700 font-medium whitespace-nowrap">
          {data.activityIds.length} selected
        </div>
      </div>

      {lookupsLoading && <div className="text-sm text-charcoal-400 py-6">Loading activities…</div>}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6">
        {activities.map((a) => {
          const selected = data.activityIds.includes(a.id);
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => toggleArrayValue('activityIds', a.id)}
              className={
                'p-4 rounded-xl border-2 text-left transition ' +
                (selected ? 'border-forest-700 bg-forest-50' : 'border-cream-200 hover:border-forest-300')
              }
            >
              <div className={'font-medium ' + (selected ? 'text-forest-700' : 'text-charcoal-700')}>{a.name}</div>
              {a.description && <div className="text-xs text-charcoal-400 mt-1 line-clamp-2">{a.description}</div>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
