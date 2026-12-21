import { useState } from 'react';
import { useTripBuilder } from '../../hooks/useTripBuilder.js';
import { Input } from '../../../../components/ui/Input.jsx';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../../config/api.js';

const DEFAULT_LOCATIONS = [
  { value: 'Kandy', emoji: '⛰', note: 'Hill country capital' },
  { value: 'Colombo', emoji: '🏙', note: 'West-coast hub' },
  { value: 'Ella', emoji: '🌿', note: 'Mountain village' },
  { value: 'Nuwara Eliya', emoji: '🍃', note: 'Cool hill station' },
  { value: 'Galle', emoji: '🏖', note: 'Historic coastal fort' },
  { value: 'Negombo', emoji: '✈', note: 'Near the airport' },
];

const DAY_OPTIONS = [1, 2, 3, 4, 5, 7, 10];

export default function Step01StartDestinations() {
  const { data, updateField, toggleArrayValue, destinations, lookupsLoading, setFocusPlace } = useTripBuilder();
  const { data: apiLocations } = useQuery({
    queryKey: ['starting-locations'],
    queryFn: async () => (await api.get('/public/starting-locations')).data.data,
    staleTime: 5 * 60 * 1000,
  });
  const LOCATIONS = apiLocations && apiLocations.length > 0
    ? apiLocations.map((l) => ({ value: l.name, emoji: l.emoji || '📍', note: l.note || '', places: l.places || [] }))
    : DEFAULT_LOCATIONS;
  const [open, setOpen] = useState(false);
  const isCustom = data.startingLocation && !LOCATIONS.some((l) => l.value === data.startingLocation);
  const chosen = destinations.filter((d) => data.destinationIds.includes(d.id));
  const startLoc = LOCATIONS.find((l) => l.value === data.startingLocation);
  const startPlaces = ((startLoc && startLoc.places) || []).filter((p) => p.isActive !== false);
  const customDays = !DAY_OPTIONS.includes(Number(data.durationDays));

  const pick = (value) => {
    updateField('startingLocation', value);
    setOpen(true);
  };

  const togglePlace = (p) => {
    const ids = data.placeIds || [];
    const names = data.placeNames || [];
    const isOn = ids.includes(p.id);
    const match = (p.linkedDestinationId && destinations.find((d) => d.id === Number(p.linkedDestinationId))) ||
      destinations.find((d) => d.name.trim().toLowerCase() === p.name.trim().toLowerCase());
    if (isOn) {
      updateField('placeIds', ids.filter((x) => x !== p.id));
      updateField('placeNames', names.filter((n) => n !== p.name));
      if (match && data.destinationIds.includes(match.id)) {
        updateField('destinationIds', data.destinationIds.filter((x) => x !== match.id));
      }
    } else {
      updateField('placeIds', [...ids, p.id]);
      updateField('placeNames', [...names, p.name]);
      if (match && !data.destinationIds.includes(match.id)) {
        updateField('destinationIds', [...data.destinationIds, match.id]);
      }
      if (match && setFocusPlace) setFocusPlace(match.id);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-cream-200 p-6 sm:p-8">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-cream-200 px-3 py-1 text-[10px] font-display font-semibold uppercase tracking-[0.22em] text-[#A67C2E] mb-3"><span className="w-1.5 h-1.5 rounded-full bg-earth-500" />Step 1 of 8</p>
      <h2 className="text-2xl font-display text-forest-700 mb-2">Where does your trip start?</h2>
      <p className="text-sm text-charcoal-500 mb-6">Tap your starting place — a window opens where you pick your destinations, trip length and travel date, all in one go.</p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
        {LOCATIONS.map((loc) => {
          const selected = data.startingLocation === loc.value;
          return (
            <button
              key={loc.value}
              type="button"
              onClick={() => pick(loc.value)}
              className={
                'p-4 rounded-xl border-2 text-left transition ' +
                (selected ? 'border-forest-700 bg-forest-50' : 'border-cream-200 hover:border-forest-300 bg-white')
              }
            >
              <div className="text-2xl mb-1">{loc.emoji}</div>
              <div className={'font-medium ' + (selected ? 'text-forest-700' : 'text-charcoal-700')}>{loc.value}</div>
              <div className="text-xs text-charcoal-400">{loc.note}</div>
            </button>
          );
        })}
      </div>

      <div className="mb-6">
        <label className="text-sm text-charcoal-500 mb-2 block">Or enter a custom location</label>
        <Input
          placeholder="e.g. Dambulla, Bentota, Jaffna…"
          value={isCustom ? data.startingLocation : ''}
          onChange={(e) => updateField('startingLocation', e.target.value)}
        />
      </div>

      {(data.placeNames || []).length > 0 && (
        <div className="mb-5">
          <div className="text-charcoal-400 text-sm mb-1.5">Places you picked around {data.startingLocation}</div>
          <div className="flex flex-wrap gap-1.5">
            {(data.placeNames || []).map((n) => (
              <span key={n} className="px-2.5 py-1 rounded-full bg-forest-50 text-forest-700 text-xs font-medium">{n}</span>
            ))}
          </div>
        </div>
      )}

      {chosen.length > 0 && (
        <div className="mb-5">
          <div className="text-charcoal-400 text-sm mb-1.5">Your destinations</div>
          <div className="flex flex-wrap gap-1.5">
            {chosen.map((d) => (
              <span key={d.id} className="px-2.5 py-1 rounded-full bg-forest-50 text-forest-700 text-xs font-medium">{d.name}</span>
            ))}
            <span className="px-2.5 py-1 rounded-full bg-cream-200 text-charcoal-600 text-xs">
              {data.durationDays} day{Number(data.durationDays) === 1 ? '' : 's'}{data.preferredDate ? ' · from ' + data.preferredDate : ''}
            </span>
          </div>
        </div>
      )}

      <button
        type="button"
        disabled={!data.startingLocation}
        onClick={() => setOpen(true)}
        className="btn-primary px-8 disabled:opacity-50"
      >
        {chosen.length > 0 ? 'Edit destinations & dates' : 'Choose destinations & dates'}
      </button>
      {!data.startingLocation && (
        <p className="text-xs text-charcoal-400 mt-3">Pick a starting place first — the picker opens automatically.</p>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="relative bg-white w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl shadow-2xl">
            <div className="sticky top-0 bg-white/95 backdrop-blur px-6 py-4 border-b border-cream-200 flex items-start justify-between gap-4 z-10">
              <div>
                <h3 className="text-xl font-display text-forest-700">Plan from {data.startingLocation}</h3>
                <p className="text-xs text-charcoal-500 mt-0.5">Tap the places you love around your start, set how long and when — then press Done.</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="w-9 h-9 shrink-0 rounded-full bg-cream-100 text-charcoal-600 text-lg leading-none">×</button>
            </div>

            <div className="px-6 py-5 space-y-8">
              <div>
                <div className="flex items-start justify-between gap-4 mb-3">
                  <h4 className="font-display text-forest-700">Around {data.startingLocation} — tap the places you love</h4>
                  <div className="text-sm text-forest-700 font-medium whitespace-nowrap">{(data.placeIds || []).length} selected</div>
                </div>
                {startPlaces.length === 0 ? (
                  <p className="text-sm text-charcoal-400 py-2">No places are listed for {data.startingLocation} yet — no problem, press Done and Sampa will plan the best stops with you.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {startPlaces.map((p) => {
                      const selected = (data.placeIds || []).includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => togglePlace(p)}
                          className={
                            'relative flex items-start gap-2.5 rounded-xl border-2 px-3 py-2.5 text-left transition ' +
                            (selected ? 'border-forest-700 shadow-md bg-forest-50' : 'border-cream-200 hover:border-forest-300 bg-white')
                          }
                        >
                          {p.imageUrl ? (
                            <img src={p.imageUrl} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0" />
                          ) : (
                            <span className="text-xl leading-none">{p.emoji || '📍'}</span>
                          )}
                          <span>
                            <span className={'block text-sm font-medium ' + (selected ? 'text-forest-700' : 'text-charcoal-700')}>{p.name}</span>
                            {p.note && <span className="block text-xs text-charcoal-400">{p.note}</span>}
                          </span>
                          {selected && (
                            <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-forest-700 text-white flex items-center justify-center text-[10px] font-bold">✓</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <h4 className="font-display text-forest-700 mb-3">How long is your trip?</h4>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 mb-4">
                  {DAY_OPTIONS.map((n) => {
                    const selected = Number(data.durationDays) === n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => updateField('durationDays', n)}
                        className={
                          'py-3 rounded-xl border-2 transition text-center ' +
                          (selected ? 'border-forest-700 bg-forest-50 text-forest-700' : 'border-cream-200 hover:border-forest-300 text-charcoal-600')
                        }
                      >
                        <div className="text-xl font-display">{n}</div>
                        <div className="text-[10px] uppercase tracking-wider">day{n === 1 ? '' : 's'}</div>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={customDays ? data.durationDays : ''}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      updateField('durationDays', isNaN(v) ? 1 : Math.max(1, Math.min(30, v)));
                    }}
                    placeholder="Custom"
                    className="input-base w-24"
                  />
                  <span className="text-sm text-charcoal-400">days (max 30)</span>
                </div>
              </div>

              <div>
                <h4 className="font-display text-forest-700 mb-3">When do you want to start?</h4>
                <input
                  type="date"
                  value={data.preferredDate || ''}
                  onChange={(e) => updateField('preferredDate', e.target.value)}
                  className="input-base max-w-xs"
                />
                <p className="text-xs text-charcoal-400 mt-2">Not sure yet? Leave it empty — you can confirm the date with Sampa Ceylon Tours later.</p>
              </div>
            </div>

            <div className="sticky bottom-0 bg-white/95 backdrop-blur px-6 py-4 border-t border-cream-200 flex items-center justify-between gap-4">
              <div className="text-sm text-charcoal-500">
                {(data.placeIds || []).length} place{(data.placeIds || []).length === 1 ? '' : 's'} · {data.durationDays} day{Number(data.durationDays) === 1 ? '' : 's'}
                {(data.placeIds || []).length === 0 && <span className="text-earth-600 block sm:inline"> — tap the places you love</span>}
              </div>
              <button type="button" onClick={() => setOpen(false)} className="btn-primary px-8 shrink-0">Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
