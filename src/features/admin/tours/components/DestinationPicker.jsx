import { useQuery } from '@tanstack/react-query';
import { api } from '../../../../config/api.js';

export function DestinationPicker({ value, onChange }) {
  const q = useQuery({
    queryKey: ['admin', 'destinations', 'list'],
    queryFn: async () => (await api.get('/admin/destinations')).data.data,
  });

  const items = q.data || [];

  function toggle(id) {
    const set = new Set(value);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    onChange(Array.from(set));
  }

  if (q.isLoading) return <p className="text-sm text-charcoal-400">Loading destinations…</p>;
  if (items.length === 0) return <p className="text-sm text-charcoal-400">No destinations available.</p>;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {items.map((d) => {
        const selected = value.includes(d.id);
        return (
          <button
            key={d.id}
            type="button"
            onClick={() => toggle(d.id)}
            className={
              'flex items-center gap-2 p-2 rounded-lg border-2 text-left transition text-sm ' +
              (selected ? 'border-forest-700 bg-forest-50' : 'border-cream-200 hover:border-forest-300')
            }
          >
            <div className={'flex-shrink-0 w-5 h-5 rounded flex items-center justify-center text-xs ' +
              (selected ? 'bg-forest-700 text-white' : 'border-2 border-cream-300')}>
              {selected ? '✓' : ''}
            </div>
            <div className="flex-1 min-w-0">
              <div className={'truncate ' + (selected ? 'text-forest-700 font-medium' : 'text-charcoal-700')}>
                {d.name}
              </div>
              {d.region && <div className="text-[10px] text-charcoal-400 truncate">{d.region}</div>}
            </div>
          </button>
        );
      })}
    </div>
  );
}
