import { useTripBuilder } from '../../hooks/useTripBuilder.js';
import { formatLkr } from '../../../../utils/format.js';

const UNIT_LABEL = {
  per_day: 'per day',
  per_person_per_day: 'per person / day',
  per_trip: 'per trip',
  free: 'free',
};

export default function Step05Transportation() {
  const { data, updateField, transportation, lookupsLoading } = useTripBuilder();
  const totalTravelers = (Number(data.adults) || 0) + (Number(data.children) || 0) + (Number(data.infants) || 0);

  return (
    <div className="bg-white rounded-2xl border border-cream-200 p-6 sm:p-8">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-cream-200 px-3 py-1 text-[10px] font-display font-semibold uppercase tracking-[0.22em] text-[#A67C2E] mb-3"><span className="w-1.5 h-1.5 rounded-full bg-earth-500" />Step 3 of 8</p>
      <h2 className="text-2xl font-display text-forest-700 mb-2">How do you want to get around?</h2>
      <p className="text-sm text-charcoal-500 mb-6">Optional — pick a preferred mode of transport.</p>

      {lookupsLoading && <div className="text-sm text-charcoal-400 py-6">Loading transportation options…</div>}

      <div className="space-y-3">
        <button
          type="button"
          onClick={() => updateField('transportationId', null)}
          className={
            'w-full text-left p-4 rounded-xl border-2 transition ' +
            (data.transportationId === null ? 'border-forest-700 bg-forest-50' : 'border-cream-200 hover:border-forest-300')
          }
        >
          <div className={'font-medium ' + (data.transportationId === null ? 'text-forest-700' : 'text-charcoal-700')}>Not sure yet</div>
          <div className="text-xs text-charcoal-400">Let your guide recommend the best option</div>
        </button>

        {transportation.map((t) => {
          const selected = data.transportationId === t.id;
          const tooSmall = t.capacity && totalTravelers > t.capacity;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => updateField('transportationId', t.id)}
              disabled={tooSmall}
              className={
                'w-full text-left p-4 rounded-xl border-2 transition ' +
                (tooSmall ? 'border-cream-200 opacity-50 cursor-not-allowed' :
                 selected ? 'border-forest-700 bg-forest-50' : 'border-cream-200 hover:border-forest-300')
              }
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className={'font-medium ' + (selected ? 'text-forest-700' : 'text-charcoal-700')}>{t.name}</div>
                  {t.description && <div className="text-xs text-charcoal-400 mt-1">{t.description}</div>}
                  {t.capacity && (
                    <div className={'text-xs mt-1 ' + (tooSmall ? 'text-red-500' : 'text-charcoal-400')}>
                      Capacity: {t.capacity} {tooSmall ? '(too small for ' + totalTravelers + ' travelers)' : ''}
                    </div>
                  )}
                </div>
                <div className="text-right whitespace-nowrap">
                  {t.basePriceLkr !== null && (
                    <>
                      <div className="text-sm font-medium text-forest-700">{formatLkr(t.basePriceLkr)}</div>
                      <div className="text-[11px] text-charcoal-400">{UNIT_LABEL[t.priceUnit] || ''}</div>
                    </>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
