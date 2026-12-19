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

const UNITS = ['fixed', 'per_day', 'per_person', 'per_person_per_day', 'per_km', 'percentage', 'boolean', 'multiplier'];
const EMPTY = { code: '', label: '', description: '', value: 0, unit: 'fixed', currencyCode: 'LKR', isActive: true, sortOrder: 0 };

export default function PricingRulesPage() {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const q = useQuery({
    queryKey: ['admin', 'pricing'],
    queryFn: async () => (await api.get('/admin/pricing-rules')).data.data,
  });

  function openCreate() { setForm(EMPTY); setError(''); setEditing('new'); }
  function openEdit(r) {
    setForm({
      code: r.code, label: r.label, description: r.description || '',
      value: r.value, unit: r.unit, currencyCode: r.currencyCode,
      isActive: r.isActive, sortOrder: r.sortOrder,
    });
    setError('');
    setEditing(r);
  }
  function close() { setEditing(null); setError(''); }

  async function save(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        label: form.label,
        description: form.description || null,
        value: Number(form.value),
        unit: form.unit,
        currencyCode: form.currencyCode,
        isActive: form.isActive,
        sortOrder: form.sortOrder,
      };
      if (editing === 'new') {
        await api.post('/admin/pricing-rules', { code: form.code, ...payload });
      } else {
        await api.put('/admin/pricing-rules/' + editing.id, payload);
      }
      await q.refetch();
      close();
    } catch (err) {
      setError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function remove(r) {
    try {
      await api.delete('/admin/pricing-rules/' + r.id);
      await q.refetch();
    } catch { alert('Delete failed'); }
  }

  return (
    <div>
      <AdminHeader
        title="Pricing Rules"
        subtitle="Values used by the automated estimate engine. Update carefully — changes affect new estimates."
        action={<Button onClick={openCreate} className="!py-2">+ Add rule</Button>}
      />

      <div className="bg-white rounded-2xl border border-cream-200 overflow-hidden">
        <AdminTable
          columns={[
            { key: 'code', label: 'Code', render: (r) => <span className="font-mono text-xs text-charcoal-500">{r.code}</span> },
            { key: 'label', label: 'Label', render: (r) => <span className="font-medium text-forest-700">{r.label}</span> },
            { key: 'value', label: 'Value', align: 'right', render: (r) => (
              <span className="font-mono text-sm">{Number(r.value).toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
            )},
            { key: 'unit', label: 'Unit', align: 'center', render: (r) => <span className="text-xs text-charcoal-500">{r.unit}</span> },
            { key: 'isActive', label: 'Active', align: 'center', render: (r) => (
              <span className={'text-xs px-2 py-0.5 rounded-full ' + (r.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500')}>
                {r.isActive ? 'On' : 'Off'}
              </span>
            )},
          ]}
          rows={q.data}
          loading={q.isLoading}
          actions={(r) => (
            <div className="flex gap-2 justify-end">
              <button onClick={() => openEdit(r)} className="text-xs text-forest-600 hover:underline">Edit</button>
              <ConfirmButton onConfirm={() => remove(r)} message={'Delete "' + r.code + '"?'} className="text-xs text-red-600 hover:underline">Delete</ConfirmButton>
            </div>
          )}
        />
      </div>

      <AdminModal open={!!editing} onClose={close} title={editing === 'new' ? 'New pricing rule' : 'Edit ' + (editing && editing.code)}>
        <form onSubmit={save} className="space-y-4">
          {editing === 'new' && (
            <FormField label="Code" hint="Lowercase letters, digits, dots and underscores. Example: guide.per_day" required>
              <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required />
            </FormField>
          )}
          <FormField label="Label" required>
            <Input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} required />
          </FormField>
          <FormField label="Description">
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className="input-base resize-y" />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Value" required>
              <Input type="number" step="0.0001" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} required />
            </FormField>
            <FormField label="Unit">
              <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="input-base">
                {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Status">
              <select value={form.isActive ? 'true' : 'false'} onChange={(e) => setForm({ ...form, isActive: e.target.value === 'true' })} className="input-base">
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </FormField>
            <FormField label="Sort order">
              <Input type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: parseInt(e.target.value, 10) || 0 })} />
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
