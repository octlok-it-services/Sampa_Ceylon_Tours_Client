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

const EMPTY = { name: '', description: '', icon: '', isActive: true, sortOrder: 0 };

export default function ActivityListPage() {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const q = useQuery({
    queryKey: ['admin', 'activities'],
    queryFn: async () => (await api.get('/admin/activities')).data.data,
  });

  function openCreate() {
    setForm(EMPTY);
    setError('');
    setEditing('new');
  }
  function openEdit(a) {
    setForm({ name: a.name, description: a.description || '', icon: a.icon || '', isActive: a.isActive, sortOrder: a.sortOrder });
    setError('');
    setEditing(a);
  }
  function close() { setEditing(null); setError(''); }

  async function save(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (editing === 'new') await api.post('/admin/activities', form);
      else await api.put('/admin/activities/' + editing.id, form);
      await q.refetch();
      close();
    } catch (err) {
      setError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function remove(a) {
    try {
      await api.delete('/admin/activities/' + a.id);
      await q.refetch();
    } catch (err) {
      alert('Delete failed');
    }
  }

  return (
    <div>
      <AdminHeader
        title="Activities"
        subtitle="Activities shown in the trip builder and tour filters."
        action={<Button onClick={openCreate} className="!py-2">+ Add activity</Button>}
      />

      <div className="bg-white rounded-2xl border border-cream-200 overflow-hidden">
        <AdminTable
          columns={[
            { key: 'name', label: 'Name', render: (a) => <span className="font-medium text-forest-700">{a.name}</span> },
            { key: 'slug', label: 'Slug', render: (a) => <span className="font-mono text-xs text-charcoal-400">{a.slug}</span> },
            { key: 'description', label: 'Description', render: (a) => <span className="text-xs text-charcoal-500 line-clamp-1">{a.description || '—'}</span> },
            { key: 'isActive', label: 'Active', align: 'center', render: (a) => (
              <span className={'text-xs px-2 py-0.5 rounded-full ' + (a.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500')}>
                {a.isActive ? 'Active' : 'Hidden'}
              </span>
            )},
          ]}
          rows={q.data}
          loading={q.isLoading}
          emptyMessage="No activities yet. Add your first one."
          actions={(a) => (
            <div className="flex gap-2 justify-end">
              <button onClick={() => openEdit(a)} className="text-xs text-forest-600 hover:underline">Edit</button>
              <ConfirmButton
                onConfirm={() => remove(a)}
                message={'Delete "' + a.name + '"? This also removes it from any tours using it.'}
                className="text-xs text-red-600 hover:underline"
              >
                Delete
              </ConfirmButton>
            </div>
          )}
        />
      </div>

      <AdminModal open={!!editing} onClose={close} title={editing === 'new' ? 'New activity' : 'Edit activity'}>
        <form onSubmit={save} className="space-y-4">
          <FormField label="Name" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </FormField>
          <FormField label="Description" hint="Optional short description shown in the UI.">
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
              className="input-base resize-y"
            />
          </FormField>
          <FormField label="Icon" hint="Optional icon name or emoji (e.g. 🥾).">
            <Input value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} placeholder="Optional" />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Sort order">
              <Input
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: parseInt(e.target.value, 10) || 0 })}
              />
            </FormField>
            <FormField label="Status">
              <select
                value={form.isActive ? 'true' : 'false'}
                onChange={(e) => setForm({ ...form, isActive: e.target.value === 'true' })}
                className="input-base"
              >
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
