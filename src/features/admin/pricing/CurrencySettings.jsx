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

const EMPTY = { code: '', name: '', symbol: '', rateToLkr: 1, isActive: true, isDefault: false };

export default function CurrencySettings() {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const q = useQuery({
    queryKey: ['admin', 'currencies'],
    queryFn: async () => (await api.get('/admin/currencies')).data.data,
  });

  function openCreate() { setForm(EMPTY); setError(''); setEditing('new'); }
  function openEdit(c) {
    setForm({ code: c.code, name: c.name, symbol: c.symbol || '', rateToLkr: c.rateToLkr, isActive: c.isActive, isDefault: c.isDefault });
    setError('');
    setEditing(c);
  }
  function close() { setEditing(null); setError(''); }

  async function save(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        symbol: form.symbol || null,
        rateToLkr: Number(form.rateToLkr),
        isActive: form.isActive,
        isDefault: form.isDefault,
      };
      if (editing === 'new') {
        await api.post('/admin/currencies', { code: form.code.toUpperCase(), ...payload });
      } else {
        await api.put('/admin/currencies/' + editing.code, payload);
      }
      await q.refetch();
      close();
    } catch (err) {
      setError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function makeDefault(c) {
    try {
      await api.put('/admin/currencies/' + c.code, { isDefault: true });
      await q.refetch();
    } catch { alert('Failed'); }
  }

  async function remove(c) {
    try {
      await api.delete('/admin/currencies/' + c.code);
      await q.refetch();
    } catch (err) {
      alert((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Delete failed');
    }
  }

  return (
    <div>
      <AdminHeader
        title="Currencies"
        subtitle="Supported display currencies for the estimate engine."
        action={<Button onClick={openCreate} className="!py-2">+ Add currency</Button>}
      />

      <div className="bg-white rounded-2xl border border-cream-200 overflow-hidden">
        <AdminTable
          columns={[
            { key: 'code', label: 'Code', render: (c) => (
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-forest-700">{c.code}</span>
                {c.isDefault && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-earth-500 text-forest-900 font-semibold">DEFAULT</span>}
              </div>
            )},
            { key: 'name', label: 'Name' },
            { key: 'symbol', label: 'Symbol', align: 'center', render: (c) => c.symbol || '—' },
            { key: 'rateToLkr', label: 'Rate to LKR', align: 'right', render: (c) => (
              <span className="font-mono text-sm">{c.rateToLkr.toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
            )},
            { key: 'isActive', label: 'Status', align: 'center', render: (c) => (
              <span className={'text-xs px-2 py-0.5 rounded-full ' + (c.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500')}>
                {c.isActive ? 'Active' : 'Hidden'}
              </span>
            )},
          ]}
          rows={q.data}
          keyField="code"
          loading={q.isLoading}
          actions={(c) => (
            <div className="flex gap-2 justify-end">
              {!c.isDefault && (
                <button onClick={() => makeDefault(c)} className="text-xs text-forest-600 hover:underline">Set default</button>
              )}
              <button onClick={() => openEdit(c)} className="text-xs text-forest-600 hover:underline">Edit</button>
              {!c.isDefault && (
                <ConfirmButton onConfirm={() => remove(c)} message={'Delete currency ' + c.code + '?'} className="text-xs text-red-600 hover:underline">Delete</ConfirmButton>
              )}
            </div>
          )}
        />
      </div>

      <AdminModal open={!!editing} onClose={close} title={editing === 'new' ? 'New currency' : 'Edit ' + (editing && editing.code)}>
        <form onSubmit={save} className="space-y-4">
          {editing === 'new' && (
            <FormField label="Currency code" hint="3-letter ISO code (e.g. USD, EUR)." required>
              <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} maxLength={3} required />
            </FormField>
          )}
          <FormField label="Name" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Symbol">
              <Input value={form.symbol} onChange={(e) => setForm({ ...form, symbol: e.target.value })} placeholder="$" />
            </FormField>
            <FormField label="Rate to LKR" hint="How much LKR is 1 unit?" required>
              <Input type="number" min="0" step="0.0001" value={form.rateToLkr} onChange={(e) => setForm({ ...form, rateToLkr: e.target.value })} required />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Status">
              <select value={form.isActive ? 'true' : 'false'} onChange={(e) => setForm({ ...form, isActive: e.target.value === 'true' })} className="input-base">
                <option value="true">Active</option>
                <option value="false">Hidden</option>
              </select>
            </FormField>
            <FormField label="Default">
              <select value={form.isDefault ? 'true' : 'false'} onChange={(e) => setForm({ ...form, isDefault: e.target.value === 'true' })} className="input-base">
                <option value="false">No</option>
                <option value="true">Yes (unset others)</option>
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
