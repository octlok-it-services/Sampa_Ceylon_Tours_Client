import { Input } from '../../../components/ui/Input.jsx';

const REGIONS = ['Central', 'Cultural Triangle', 'Uva', 'Southern', 'Western', 'Northern', 'Eastern'];
const CATEGORIES = ['Cultural', 'Nature', 'Adventure', 'Beach', 'Wildlife', 'Historical'];

export function DestinationFilters({ filters, onChange }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-8">
      <div className="md:col-span-2">
        <Input
          placeholder="Search destinations…"
          value={filters.search || ''}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
        />
      </div>
      <select
        value={filters.region || ''}
        onChange={(e) => onChange({ ...filters, region: e.target.value })}
        className="input-base"
      >
        <option value="">All regions</option>
        {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
      </select>
      <select
        value={filters.category || ''}
        onChange={(e) => onChange({ ...filters, category: e.target.value })}
        className="input-base"
      >
        <option value="">All categories</option>
        {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
    </div>
  );
}
