import { useQuery } from '@tanstack/react-query';
import { useTripBuilder } from '../../hooks/useTripBuilder.js';
import { api } from '../../../../config/api.js';

export default function Step08Budget() {
  const { data, updateField } = useTripBuilder();
  const currenciesQ = useQuery({
    queryKey: ['currencies', 'public'],
    queryFn: async () => (await api.get('/public/currencies')).data.data,
  });
  const currencies = currenciesQ.data || [];

  return (
    <div className="bg-white rounded-2xl border border-cream-200 p-6 sm:p-8">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-cream-200 px-3 py-1 text-[10px] font-display font-semibold uppercase tracking-[0.22em] text-[#A67C2E] mb-3"><span className="w-1.5 h-1.5 rounded-full bg-earth-500" />Step 6 of 8</p>
      <h2 className="text-2xl font-display text-forest-700 mb-2">What's your budget?</h2>
      <p className="text-sm text-charcoal-500 mb-6">
        Optional — helps us tailor recommendations. You'll get a final quote before anything is confirmed.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <label className="text-sm text-charcoal-500 mb-2 block">Approximate budget</label>
          <input
            type="number"
            min="0"
            step="50"
            value={data.budgetAmount || ''}
            onChange={(e) => updateField('budgetAmount', e.target.value ? Number(e.target.value) : null)}
            placeholder="e.g. 800"
            className="input-base"
          />
        </div>
        <div>
          <label className="text-sm text-charcoal-500 mb-2 block">Currency</label>
          <select
            value={data.budgetCurrency || 'USD'}
            onChange={(e) => updateField('budgetCurrency', e.target.value)}
            className="input-base"
          >
            {currencies.length === 0 && <option value="USD">USD</option>}
            {currencies.map((c) => (
              <option key={c.code} value={c.code}>{c.code} ({c.symbol})</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-6 p-4 rounded-xl bg-cream-50 text-xs text-charcoal-500 leading-relaxed">
        Your budget is shared privately with your guide — not shown to other travelers. The estimate on the right is a
        preliminary calculation. The final quotation is confirmed by your guide after review.
      </div>
    </div>
  );
}
