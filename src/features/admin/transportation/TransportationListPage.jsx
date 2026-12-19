import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../config/api.js';
import { AdminHeader } from '../../../components/admin/AdminHeader.jsx';
import { AdminTable } from '../../../components/admin/AdminTable.jsx';
import { AdminModal } from '../../../components/admin/AdminModal.jsx';
import { FormField } from '../../../components/admin/FormField.jsx';
import { ConfirmButton } from '../../../components/admin/ConfirmButton.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { Input } from '../../../components/ui/Input.jsx';
import { formatLkr } from '../../../utils/format.js';

const UNITS = [
  { value: 'per_day', label: 'Per day' },
  { value: 'per_person_per_day', label: 'Per person / day' },
  { value: 'per_trip', label: 'Per trip' },
  { value: 'free', label: 'Free' },
];

const EMPTY = { name: '', description: '', capacity: '', basePriceLkr: '', priceUnit: 'per_day', isActive: true, sortOrder: 0 };

export default function TransportationListPage() {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const q = useQuery({
    queryKey: ['admin', 'transportation'],
    queryFn: async () => (await api.get('/admin/transportation-options')).data.data,
  });

  function openCreate() { setForm(EMPTY); setError(''); setEditing('new'); }
  function openEdit(t) {
    setForm({
      name: t.name, description: t.description || '',
      capacity: t.capacity ?? '', basePriceLkr: t.basePriceLkr ?? '',
      priceUnit: t.priceUnit, isActive: t.isActive, sortOrder: t.sortOrder,
    });
    setError('');
    setEditing(t);
  }
  function close() { setEditing(null); setError(''); }

  async function save(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        description: form.description || null,
        capacity: form.capacity === '' ? null : Number(form.capacity),
        basePriceLkr: form.basePriceLkr === '' ? null : Number(form.basePriceLkr),
        priceUnit: form.priceUnit,
        isActive: form.isActive,
        sortOrder: form.sortOrder,
      };
      if (editing === 'new') await api.post('/admin/transportation-options', payload);
      else await api.put('/admin/transportation-options/' + editing.id, payload);
      await q.refetch();
      close();
    } catch (err) {
      setError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function remove(t) {
    try {
      await api.delete('/admin/transportation-options/' + t.id);
      await q.refetch();
    } catch { alert('Delete failed'); }
  }

  return (
    <div>
      <AdminHeader
        title="Transportation Options"
        subtitle="Vehicles and modes of transport offered to travelers."
        action={<Button onClick={openCreate} className="!py-2">+ Add option</Button>}
      />

      <div className="bg-white rounded-2xl border border-cream-200 overflow-hidden">
        <AdminTable
          columns={[
            { key: 'name', label: 'Name', render: (t) => <span className="font-medium text-forest-700">{t.name}</span> },
            { key: 'capacity', label: 'Capacity', align: 'center', render: (t) => t.capacity || '—' },
            { key: 'basePriceLkr', label: 'Price', align: 'right', render: (t) => (
              <div>
                <div className="text-forest-700 font-medium">{t.basePriceLkr !== null ? formatLkr(t.basePriceLkr) : '—'}</div>
                <div className="text-[10px] text-charcoal-400">{t.priceUnit.replace(/_/g, ' ')}</div>
              </div>
            )},
            { key: 'isActive', label: 'Active', align: 'center', render: (t) => (
              <span className={'text-xs px-2 py-0.5 rounded-full ' + (t.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500')}>
                {t.isActive ? 'Active' : 'Hidden'}
              </span>
            )},
          ]}
          rows={q.data}
          loading={q.isLoading}
          emptyMessage="No transportation options yet."
          actions={(t) => (
            <div className="flex gap-2 justify-end">
              <button onClick={() => openEdit(t)} className="text-xs text-forest-600 hover:underline">Edit</button>
              <ConfirmButton onConfirm={() => remove(t)} message={'Delete "' + t.name + '"?'} className="text-xs text-red-600 hover:underline">Delete</ConfirmButton>
            </div>
          )}
        />
      </div>

      <AdminModal open={!!editing} onClose={close} title={editing === 'new' ? 'New transportation option' : 'Edit transportation option'}>
        <form onSubmit={save} className="space-y-4">
          <FormField label="Name" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </FormField>
          <FormField label="Description">
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className="input-base resize-y" />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Capacity" hint="Max travelers per vehicle">
              <Input type="number" min="0" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
            </FormField>
            <FormField label="Base price (LKR)">
              <Input type="number" min="0" step="0.01" value={form.basePriceLkr} onChange={(e) => setForm({ ...form, basePriceLkr: e.target.value })} />
            </FormField>
          </div>
          <FormField label="Pricing unit" required>
            <select value={form.priceUnit} onChange={(e) => setForm({ ...form, priceUnit: e.target.value })} className="input-base">
              {UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
            </select>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Sort order">
              <Input type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: parseInt(e.target.value, 10) || 0 })} />
            </FormField>
            <FormField label="Status">
              <select value={form.isActive ? 'true' : 'false'} onChange={(e) => setForm({ ...form, isActive: e.target.value === 'true' })} className="input-base">
                <option value="true">Active</option>
                <option value="false">Hidden</option>
              </select>
            </FormField>
          </div>
          {error && <div className="text-sm text-red-600">{error}</div>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={close}>Cancel</Button>
            <Button type="submit" loading={saving}>Save</Button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
