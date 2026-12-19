import { Input } from '../../../../components/ui/Input.jsx';

export function ListEditor({ items, onChange, placeholder }) {
  function update(i, value) {
    const next = items.slice();
    next[i] = value;
    onChange(next);
  }
  function add() {
    onChange([...items, '']);
  }
  function remove(i) {
    onChange(items.filter((_, idx) => idx !== i));
  }

  return (
    <div className="space-y-2">
      {items.length === 0 && (
        <p className="text-sm text-charcoal-400 p-3 rounded-lg bg-cream-50 text-center">
          Nothing yet. Add your first item below.
        </p>
      )}
      {items.map((item, i) => (
        <div key={i} className="flex gap-2">
          <Input
            value={item || ''}
            onChange={(e) => update(i, e.target.value)}
            placeholder={placeholder || 'Item ' + (i + 1)}
          />
          <button
            type="button"
            onClick={() => remove(i)}
            className="px-3 text-red-600 text-sm hover:bg-red-50 rounded-lg transition"
          >
            ✕
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={add}
        className="w-full py-2 rounded-lg border-2 border-dashed border-cream-300 text-charcoal-500 text-sm hover:border-forest-300 hover:text-forest-700 transition"
      >
        + Add item
      </button>
    </div>
  );
}
