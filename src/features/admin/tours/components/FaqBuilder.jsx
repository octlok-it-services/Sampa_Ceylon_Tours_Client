import { Input } from '../../../../components/ui/Input.jsx';

export function FaqBuilder({ items, onChange }) {
  function update(i, field, value) {
    const next = items.slice();
    next[i] = { ...next[i], [field]: value };
    onChange(next);
  }
  function add() {
    onChange([...items, { q: '', a: '' }]);
  }
  function remove(i) {
    onChange(items.filter((_, idx) => idx !== i));
  }

  return (
    <div className="space-y-3">
      {items.length === 0 && (
        <p className="text-sm text-charcoal-400 p-4 rounded-lg bg-cream-50 text-center">
          No FAQs yet. Optional but helpful for common questions.
        </p>
      )}

      {items.map((item, i) => (
        <div key={i} className="p-4 rounded-xl border border-cream-200 bg-cream-50 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-charcoal-400">FAQ {i + 1}</span>
            <button type="button" onClick={() => remove(i)} className="text-xs text-red-600 hover:underline">Remove</button>
          </div>
          <Input
            placeholder="Question"
            value={item.q || ''}
            onChange={(e) => update(i, 'q', e.target.value)}
          />
          <textarea
            placeholder="Answer"
            value={item.a || ''}
            onChange={(e) => update(i, 'a', e.target.value)}
            rows={2}
            className="input-base resize-y"
          />
        </div>
      ))}

      <button
        type="button"
        onClick={add}
        className="w-full py-2 rounded-lg border-2 border-dashed border-cream-300 text-charcoal-500 text-sm hover:border-forest-300 hover:text-forest-700 transition"
      >
        + Add FAQ
      </button>
    </div>
  );
}
