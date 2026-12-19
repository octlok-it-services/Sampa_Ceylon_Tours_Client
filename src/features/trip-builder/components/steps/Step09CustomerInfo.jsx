import { useTripBuilder } from '../../hooks/useTripBuilder.js';
import { Input } from '../../../../components/ui/Input.jsx';

const COUNTRIES = [
  'United Kingdom','United States','Canada','Australia','New Zealand','Ireland',
  'Germany','France','Italy','Spain','Netherlands','Belgium','Switzerland','Austria',
  'Sweden','Norway','Denmark','Finland','Poland','Czech Republic','Portugal','Greece',
  'Russia','Ukraine','Turkey','Israel','United Arab Emirates','Saudi Arabia','Qatar',
  'India','Pakistan','Bangladesh','Sri Lanka','Nepal','China','Japan','South Korea',
  'Singapore','Malaysia','Thailand','Vietnam','Indonesia','Philippines','Hong Kong',
  'South Africa','Egypt','Brazil','Argentina','Chile','Mexico','Other',
];

function todayPlus(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function Step09CustomerInfo() {
  const { data, updateField } = useTripBuilder();
  const minDate = todayPlus(3);

  return (
    <div className="bg-white rounded-2xl border border-cream-200 p-6 sm:p-8 space-y-5">
      <div>
        <p className="inline-flex items-center gap-1.5 rounded-full bg-cream-200 px-3 py-1 text-[10px] font-display font-semibold uppercase tracking-[0.22em] text-[#A67C2E] mb-3"><span className="w-1.5 h-1.5 rounded-full bg-earth-500" />Step 7 of 8</p>
      <h2 className="text-2xl font-display text-forest-700 mb-2">Your contact details</h2>
        <p className="text-sm text-charcoal-500">We'll send your booking reference and quotation to this email.</p>
      </div>

      <Input
        label="Full name *"
        value={data.customerName}
        onChange={(e) => updateField('customerName', e.target.value)}
        placeholder="John Smith"
      />
      <Input
        label="Email address *"
        type="email"
        value={data.customerEmail}
        onChange={(e) => updateField('customerEmail', e.target.value)}
        placeholder="john@example.com"
      />
      <Input
        label="Phone / WhatsApp (optional)"
        value={data.customerPhone}
        onChange={(e) => updateField('customerPhone', e.target.value)}
        placeholder="+44 7700 900000"
      />

      <div>
        <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Country *</label>
        <input
          list="country-list"
          value={data.customerCountry}
          onChange={(e) => updateField('customerCountry', e.target.value)}
          placeholder="Start typing your country…"
          className="input-base"
        />
        <datalist id="country-list">
          {COUNTRIES.map((c) => <option key={c} value={c} />)}
        </datalist>
      </div>

      <div>
        <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Preferred travel date *</label>
        <input
          type="date"
          value={data.preferredDate}
          min={minDate}
          onChange={(e) => updateField('preferredDate', e.target.value)}
          className="input-base"
        />
        <p className="text-xs text-charcoal-400 mt-1">Bookings usually need 3+ days of advance notice.</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Additional requirements (optional)</label>
        <textarea
          value={data.additionalRequirements}
          onChange={(e) => updateField('additionalRequirements', e.target.value)}
          rows={4}
          placeholder="Dietary needs, mobility considerations, special occasions…"
          className="input-base resize-y"
        />
      </div>
    </div>
  );
}
