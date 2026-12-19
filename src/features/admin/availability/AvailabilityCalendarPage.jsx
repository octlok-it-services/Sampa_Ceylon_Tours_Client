import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../config/api.js';
import { AdminHeader } from '../../../components/admin/AdminHeader.jsx';
import { AdminModal } from '../../../components/admin/AdminModal.jsx';
import { FormField } from '../../../components/admin/FormField.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { Input } from '../../../components/ui/Input.jsx';

const STATUS_COLORS = {
  available: 'bg-green-100 text-green-800 hover:bg-green-200',
  booked: 'bg-red-100 text-red-800 hover:bg-red-200',
  pending: 'bg-amber-100 text-amber-800 hover:bg-amber-200',
  unavailable: 'bg-gray-200 text-gray-600 hover:bg-gray-300',
};
const STATUS_LABELS = {
  available: 'Available',
  booked: 'Booked',
  pending: 'Pending',
  unavailable: 'Blocked',
};
const STATUSES = ['available', 'unavailable', 'booked', 'pending'];

const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const WEEKDAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function buildCalendar(year, month) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function ymd(year, month, day) {
  return year + '-' + String(month + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
}

export default function AvailabilityCalendarPage() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(null);
  const [form, setForm] = useState({ status: 'unavailable', note: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulk, setBulk] = useState({ from: '', to: '', status: 'unavailable', note: '' });
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkError, setBulkError] = useState('');

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const from = ymd(year, month, 1);
  const to = ymd(year, month, daysInMonth);

  const q = useQuery({
    queryKey: ['admin', 'availability', from, to],
    queryFn: async () => (await api.get('/admin/availability', { params: { from, to } })).data.data,
  });

  const byDate = {};
  (q.data || []).forEach((a) => { byDate[a.date] = a; });

  function prevMonth() {
    if (month === 0) { setYear(year - 1); setMonth(11); } else { setMonth(month - 1); }
  }
  function nextMonth() {
    if (month === 11) { setYear(year + 1); setMonth(0); } else { setMonth(month + 1); }
  }

  function openDate(day) {
    const dateStr = ymd(year, month, day);
    const existing = byDate[dateStr];
    setSelectedDate(dateStr);
    setForm({
      status: existing ? existing.status : 'unavailable',
      note: (existing && existing.note) || '',
    });
    setError('');
  }
  function closeDate() { setSelectedDate(null); setError(''); }

  async function saveDate(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post('/admin/availability', {
        date: selectedDate,
        status: form.status,
        note: form.note || null,
      });
      await q.refetch();
      closeDate();
    } catch (err) {
      setError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function clearDate() {
    try {
      await api.delete('/admin/availability/' + selectedDate);
      await q.refetch();
      closeDate();
    } catch {
      setError('Failed to clear');
    }
  }

  async function saveBulk(e) {
    e.preventDefault();
    setBulkError('');
    setBulkSaving(true);
    try {
      await api.post('/admin/availability/range', {
        from: bulk.from, to: bulk.to, status: bulk.status, note: bulk.note || null,
      });
      await q.refetch();
      setBulkOpen(false);
      setBulk({ from: '', to: '', status: 'unavailable', note: '' });
    } catch (err) {
      setBulkError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Bulk save failed');
    } finally {
      setBulkSaving(false);
    }
  }

  const cells = buildCalendar(year, month);
  const todayStr = ymd(today.getFullYear(), today.getMonth(), today.getDate());

  return (
    <div>
      <AdminHeader
        title="Availability"
        subtitle="Block dates you're unavailable, or mark them as booked. Customers can't select blocked dates."
        action={<Button onClick={() => setBulkOpen(true)} variant="secondary" className="!py-2">Bulk set range</Button>}
      />

      <div className="bg-white rounded-2xl border border-cream-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <button onClick={prevMonth} className="px-4 py-2 rounded-lg border border-cream-300 hover:bg-cream-50">←</button>
          <h3 className="text-xl font-display text-forest-700">{MONTH_NAMES[month]} {year}</h3>
          <button onClick={nextMonth} className="px-4 py-2 rounded-lg border border-cream-300 hover:bg-cream-50">→</button>
        </div>

        <div className="grid grid-cols-7 gap-1 mb-2">
          {WEEKDAYS.map((w) => (
            <div key={w} className="text-center text-xs uppercase tracking-wider text-charcoal-400 py-2">{w}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, i) => {
            if (!day) return <div key={'empty' + i} />;
            const dateStr = ymd(year, month, day);
            const entry = byDate[dateStr];
            const isToday = dateStr === todayStr;
            const status = entry ? entry.status : null;
            const colorCls = status ? STATUS_COLORS[status] : 'bg-cream-50 text-charcoal-500 hover:bg-cream-100';
            return (
              <button
                key={day}
                type="button"
                onClick={() => openDate(day)}
                className={
                  'aspect-square rounded-lg p-2 text-left text-sm transition border ' +
                  (isToday ? 'border-forest-700 ' : 'border-transparent ') +
                  colorCls
                }
              >
                <div className={'font-medium ' + (isToday ? 'text-forest-700' : '')}>{day}</div>
                {status && (
                  <div className="text-[9px] uppercase tracking-wider mt-1">{STATUS_LABELS[status]}</div>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-6 pt-4 border-t border-cream-200 flex flex-wrap gap-4 text-xs">
          {STATUSES.map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div className={'w-3 h-3 rounded ' + STATUS_COLORS[s].split(' ')[0]} />
              <span className="text-charcoal-500">{STATUS_LABELS[s]}</span>
            </div>
          ))}
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-cream-50 border border-cream-300" />
            <span className="text-charcoal-500">Not set (defaults to available)</span>
          </div>
        </div>
      </div>

      <AdminModal open={!!selectedDate} onClose={closeDate} title={'Set availability — ' + selectedDate}>
        <form onSubmit={saveDate} className="space-y-4">
          <FormField label="Status">
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="input-base">
              {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
            </select>
          </FormField>
          <FormField label="Note" hint="Optional — only visible to you.">
            <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="e.g. Public holiday" />
          </FormField>
          {error && <div className="text-sm text-red-600">{error}</div>}
          <div className="flex justify-between pt-2 border-t border-cream-200">
            {byDate[selectedDate] ? (
              <button type="button" onClick={clearDate} className="text-sm text-red-600 hover:underline">Clear this date</button>
            ) : <div />}
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={closeDate}>Cancel</Button>
              <Button type="submit" loading={saving}>Save</Button>
            </div>
          </div>
        </form>
      </AdminModal>

      <AdminModal open={bulkOpen} onClose={() => setBulkOpen(false)} title="Bulk set availability">
        <form onSubmit={saveBulk} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="From" required>
              <Input type="date" value={bulk.from} onChange={(e) => setBulk({ ...bulk, from: e.target.value })} required />
            </FormField>
            <FormField label="To" required>
              <Input type="date" value={bulk.to} onChange={(e) => setBulk({ ...bulk, to: e.target.value })} required />
            </FormField>
          </div>
          <FormField label="Status">
            <select value={bulk.status} onChange={(e) => setBulk({ ...bulk, status: e.target.value })} className="input-base">
              {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
            </select>
          </FormField>
          <FormField label="Note">
            <Input value={bulk.note} onChange={(e) => setBulk({ ...bulk, note: e.target.value })} placeholder="Optional" />
          </FormField>
          {bulkError && <div className="text-sm text-red-600">{bulkError}</div>}
          <div className="flex justify-end gap-2 pt-2 border-t border-cream-200">
            <Button type="button" variant="secondary" onClick={() => setBulkOpen(false)}>Cancel</Button>
            <Button type="submit" loading={bulkSaving}>Apply to range</Button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
