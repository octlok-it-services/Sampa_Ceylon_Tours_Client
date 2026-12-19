import { Input } from '../../../../components/ui/Input.jsx';

export function ItineraryBuilder({ items, onChange }) {
  function update(i, field, value) {
    const next = items.slice();
    next[i] = { ...next[i], [field]: value };
    onChange(next);
  }
  function add() {
    onChange([...items, { title: '', description: '', estimatedMinutes: '' }]);
  }
  function remove(i) {
    if (!window.confirm('Remove day ' + (i + 1) + '?')) return;
    onChange(items.filter((_, idx) => idx !== i));
  }
  function move(i, dir) {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = items.slice();
    const tmp = next[i];
    next[i] = next[j];
    next[j] = tmp;
    onChange(next);
  }

  return (
    <div className="space-y-3">
      {items.length === 0 && (
        <p className="text-sm text-charcoal-400 p-4 rounded-lg bg-cream-50 text-center">
          No itinerary days yet. Add your first day below.
        </p>
      )}

      {items.map((day, i) => (
        <div key={i} className="p-4 rounded-xl border border-cream-200 bg-cream-50">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-earth-500 text-forest-900 flex items-center justify-center text-sm font-bold">
                {i + 1}
              </span>
              <span className="text-sm font-medium text-forest-700">Day {i + 1}</span>
            </div>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="px-2 py-1 text-xs text-charcoal-500 hover:bg-white rounded disabled:opacity-30">↑</button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} className="px-2 py-1 text-xs text-charcoal-500 hover:bg-white rounded disabled:opacity-30">↓</button>
              <button type="button" onClick={() => remove(i)} className="px-2 py-1 text-xs text-red-600 hover:bg-white rounded">Remove</button>
            </div>
          </div>

          <div className="space-y-2">
            <Input
              placeholder="Day title (e.g. Kandy City Highlights)"
              value={day.title || ''}
              onChange={(e) => update(i, 'title', e.target.value)}
            />
            <textarea
              placeholder="What happens on this day? Be descriptive."
              value={day.description || ''}
              onChange={(e) => update(i, 'description', e.target.value)}
              rows={3}
              className="input-base resize-y"
            />
            <Input
              type="number"
              min="0"
              placeholder="Estimated minutes (e.g. 480 for 8 hours)"
              value={day.estimatedMinutes || ''}
              onChange={(e) => update(i, 'estimatedMinutes', e.target.value === '' ? '' : Number(e.target.value))}
            />
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={add}
        className="w-full py-3 rounded-lg border-2 border-dashed border-cream-300 text-charcoal-500 text-sm hover:border-forest-300 hover:text-forest-700 transition"
      >
        + Add day
      </button>
    </div>
  );
}
