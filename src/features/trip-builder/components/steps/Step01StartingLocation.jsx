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

export default function Step01StartingLocation() {
  const { data, updateField } = useTripBuilder();
  const { data: apiLocations } = useQuery({
    queryKey: ['starting-locations'],
    queryFn: async () => (await api.get('/public/starting-locations')).data.data,
    staleTime: 5 * 60 * 1000,
  });
  const LOCATIONS = apiLocations && apiLocations.length > 0
    ? apiLocations.map((l) => ({ value: l.name, emoji: l.emoji || '📍', note: l.note || '' }))
    : DEFAULT_LOCATIONS;
  const isCustom = data.startingLocation && !LOCATIONS.some((l) => l.value === data.startingLocation);

  return (
    <div className="bg-white rounded-2xl border border-cream-200 p-6 sm:p-8">
      <h2 className="text-2xl font-display text-forest-700 mb-2">Where does your trip start?</h2>
      <p className="text-sm text-charcoal-500 mb-6">We'll pick you up here and plan everything from this point.</p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
        {LOCATIONS.map((loc) => {
          const selected = data.startingLocation === loc.value;
          return (
            <button
              key={loc.value}
              type="button"
              onClick={() => updateField('startingLocation', loc.value)}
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

      <div>
        <label className="text-sm text-charcoal-500 mb-2 block">Or enter a custom location</label>
        <Input
          placeholder="e.g. Dambulla, Bentota, Jaffna…"
          value={isCustom ? data.startingLocation : ''}
          onChange={(e) => updateField('startingLocation', e.target.value)}
        />
      </div>
    </div>
  );
}
