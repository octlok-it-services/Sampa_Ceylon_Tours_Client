import { useQuery } from '@tanstack/react-query';
import { api } from '../../../../config/api.js';

export function ActivityPicker({ value, onChange }) {
  const q = useQuery({
    queryKey: ['admin', 'activities', 'list'],
    queryFn: async () => (await api.get('/admin/activities')).data.data,
  });

  const items = q.data || [];

  function toggle(id) {
    const set = new Set(value);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    onChange(Array.from(set));
  }

  if (q.isLoading) return <p className="text-sm text-charcoal-400">Loading activities…</p>;
  if (items.length === 0) return <p className="text-sm text-charcoal-400">No activities available.</p>;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {items.map((a) => {
        const selected = value.includes(a.id);
        return (
          <button
            key={a.id}
            type="button"
            onClick={() => toggle(a.id)}
            className={
              'p-3 rounded-lg border-2 text-left transition text-sm ' +
              (selected ? 'border-forest-700 bg-forest-50' : 'border-cream-200 hover:border-forest-300')
            }
          >
            <div className={'font-medium ' + (selected ? 'text-forest-700' : 'text-charcoal-700')}>{a.name}</div>
            {a.description && <div className="text-[10px] text-charcoal-400 line-clamp-2 mt-0.5">{a.description}</div>}
          </button>
        );
      })}
    </div>
  );
}
