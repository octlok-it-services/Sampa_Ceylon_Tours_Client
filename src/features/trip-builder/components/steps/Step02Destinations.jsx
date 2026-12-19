import { useTripBuilder } from '../../hooks/useTripBuilder.js';

export default function Step02Destinations() {
  const { data, toggleArrayValue, destinations, lookupsLoading } = useTripBuilder();

  return (
    <div className="bg-white rounded-2xl border border-cream-200 p-6 sm:p-8">
      <div className="flex items-start justify-between mb-2 gap-4">
        <div>
          <h2 className="text-2xl font-display text-forest-700">Where do you want to go?</h2>
          <p className="text-sm text-charcoal-500 mt-1">Select one or more destinations. You can combine them freely.</p>
        </div>
        <div className="text-sm text-forest-700 font-medium whitespace-nowrap">
          {data.destinationIds.length} selected
        </div>
      </div>

      {lookupsLoading && <div className="text-sm text-charcoal-400 py-6">Loading destinations…</div>}

      {!lookupsLoading && destinations.length === 0 && (
        <div className="text-sm text-charcoal-400 py-6">No destinations are available right now.</div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6">
        {destinations.map((d) => {
          const selected = data.destinationIds.includes(d.id);
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => toggleArrayValue('destinationIds', d.id)}
              className={
                'relative rounded-xl border-2 overflow-hidden text-left transition group ' +
                (selected ? 'border-forest-700 shadow-md' : 'border-cream-200 hover:border-forest-300')
              }
            >
              <div className="aspect-[4/3] bg-forest-100 flex items-center justify-center text-forest-500 text-xs overflow-hidden">
                {d.mainImageUrl ? (
                  <img src={d.mainImageUrl} alt={d.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                ) : (
                  <span>{d.region || 'Sri Lanka'}</span>
                )}
              </div>
              {selected && (
                <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-forest-700 text-white flex items-center justify-center text-xs font-bold">✓</div>
              )}
              <div className="p-3 bg-white">
                <div className={'text-sm font-medium ' + (selected ? 'text-forest-700' : 'text-charcoal-700')}>{d.name}</div>
                <div className="text-[11px] text-charcoal-400">{d.region || ''}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
