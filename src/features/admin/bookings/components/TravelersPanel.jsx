import { useState } from 'react';
import { api } from '../../../../config/api.js';
import { Button } from '../../../../components/ui/Button.jsx';
import { Input } from '../../../../components/ui/Input.jsx';

const TYPES = [
  { value: 'adult', label: 'Adult' },
  { value: 'child', label: 'Child' },
  { value: 'infant', label: 'Infant' },
];

export function TravelersPanel({ bookingId, travelers, onUpdated }) {
  const [adding, setAdding] = useState(false);
  const [fullName, setFullName] = useState('');
  const [travelerType, setTravelerType] = useState('adult');
  const [age, setAge] = useState('');
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');

  async function add(e) {
    e.preventDefault();
    if (!fullName.trim()) return;
    setError('');
    setWorking(true);
    try {
      const r = await api.post('/admin/bookings/' + bookingId + '/travelers', {
        travelerType,
        fullName: fullName.trim(),
        age: age ? parseInt(age, 10) : undefined,
      });
      setFullName('');
      setAge('');
      setAdding(false);
      if (onUpdated) onUpdated(r.data.data);
    } catch (err) {
      setError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Failed to add');
    } finally {
      setWorking(false);
    }
  }

  async function remove(id) {
    if (!window.confirm('Remove this traveler?')) return;
    try {
      await api.delete('/admin/bookings/' + bookingId + '/travelers/' + id);
      const r = await api.get('/admin/bookings/' + bookingId);
      if (onUpdated) onUpdated(r.data.data);
    } catch (err) {
      setError('Failed to remove');
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-cream-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-display text-forest-700">Travelers</h3>
        {!adding && (
          <button onClick={() => setAdding(true)} className="text-sm text-forest-600 hover:underline">+ Add traveler</button>
        )}
      </div>

      {travelers.length === 0 && !adding && (
        <p className="text-sm text-charcoal-400">No travelers on file yet.</p>
      )}

      <ul className="space-y-2">
        {travelers.map((t) => (
          <li key={t.id} className="flex items-center justify-between p-3 rounded-lg bg-cream-50">
            <div>
              <div className="text-sm text-charcoal-700 font-medium">{t.fullName || '(unnamed)'}</div>
              <div className="text-xs text-charcoal-400 capitalize">{t.travelerType}{t.age ? ' · ' + t.age + 'y' : ''}</div>
            </div>
            <button onClick={() => remove(t.id)} className="text-xs text-red-600 hover:underline">Remove</button>
          </li>
        ))}
      </ul>

      {adding && (
        <form onSubmit={add} className="mt-4 p-4 rounded-lg border border-cream-200 space-y-3">
          <Input label="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Alice Smith" required />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-charcoal-700 mb-1.5">Type</label>
              <select value={travelerType} onChange={(e) => setTravelerType(e.target.value)} className="input-base">
                {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <Input label="Age (optional)" type="number" min="0" max="120" value={age} onChange={(e) => setAge(e.target.value)} />
          </div>
          {error && <div className="text-sm text-red-600">{error}</div>}
          <div className="flex gap-2">
            <Button type="submit" loading={working} className="!py-2 flex-1">Add</Button>
            <Button type="button" variant="secondary" onClick={() => { setAdding(false); setError(''); }} className="!py-2 flex-1">Cancel</Button>
          </div>
        </form>
      )}
    </div>
  );
}
