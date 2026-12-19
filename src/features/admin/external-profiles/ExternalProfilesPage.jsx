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

const PLATFORMS = ['getyourguide','tripadvisor','viator','airbnb','google','instagram','facebook','youtube','tiktok','other'];
const EMPTY = { platform: 'tripadvisor', label: '', profileUrl: '', isActive: true, sortOrder: 0 };

export default function ExternalProfilesPage() {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const q = useQuery({
    queryKey: ['admin', 'external-profiles'],
    queryFn: async () => (await api.get('/admin/external-profiles')).data.data,
  });

  function openCreate() { setForm(EMPTY); setError(''); setEditing('new'); }
  function openEdit(p) {
    setForm({
      platform: p.platform, label: p.label || '', profileUrl: p.profileUrl,
      isActive: p.isActive, sortOrder: p.sortOrder,
    });
    setError('');
    setEditing(p);
  }
  function close() { setEditing(null); setError(''); }

  async function save(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        label: form.label || null,
        profileUrl: form.profileUrl,
        isActive: form.isActive,
        sortOrder: form.sortOrder,
      };
      if (editing === 'new') {
        await api.post('/admin/external-profiles', { platform: form.platform, ...payload });
      } else {
        await api.put('/admin/external-profiles/' + editing.id, payload);
      }
      await q.refetch();
      close();
    } catch (err) {
      setError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function toggle(p) {
    try {
      await api.put('/admin/external-profiles/' + p.id, { isActive: !p.isActive });
      await q.refetch();
    } catch { alert('Failed'); }
  }

  async function remove(p) {
    try {
      await api.delete('/admin/external-profiles/' + p.id);
      await q.refetch();
    } catch { alert('Delete failed'); }
  }

  return (
    <div>
      <AdminHeader
        title="Travel Platforms"
        subtitle="Profiles shown on your public 'Find Me on Travel Platforms' section."
        action={<Button onClick={openCreate} className="!py-2">+ Add profile</Button>}
      />

      <div className="bg-white rounded-2xl border border-cream-200 overflow-hidden">
        <AdminTable
          columns={[
            { key: 'platform', label: 'Platform', render: (p) => (
              <span className="font-medium text-forest-700 capitalize">{p.platform}</span>
            )},
            { key: 'label', label: 'Label', render: (p) => p.label || '—' },
            { key: 'profileUrl', label: 'URL', render: (p) => (
              <a href={p.profileUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-forest-600 hover:underline truncate inline-block max-w-xs">
                {p.profileUrl}
              </a>
            )},
            { key: 'isActive', label: 'Visible', align: 'center', render: (p) => (
              <button
                onClick={() => toggle(p)}
                className={'text-xs px-2 py-0.5 rounded-full cursor-pointer ' + (p.isActive ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-gray-100 text-gray-500 hover:bg-gray-200')}
              >
                {p.isActive ? 'Visible' : 'Hidden'}
              </button>
            )},
          ]}
          rows={q.data}
          loading={q.isLoading}
          actions={(p) => (
            <div className="flex gap-2 justify-end">
              <button onClick={() => openEdit(p)} className="text-xs text-forest-600 hover:underline">Edit</button>
              <ConfirmButton onConfirm={() => remove(p)} message={'Delete ' + p.platform + ' profile?'} className="text-xs text-red-600 hover:underline">Delete</ConfirmButton>
            </div>
          )}
        />
      </div>

      <AdminModal open={!!editing} onClose={close} title={editing === 'new' ? 'New profile' : 'Edit profile'}>
        <form onSubmit={save} className="space-y-4">
          {editing === 'new' && (
            <FormField label="Platform" required>
              <select value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })} className="input-base">
                {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </FormField>
          )}
          <FormField label="Display label" hint="Optional, e.g. 'My TripAdvisor profile'">
            <Input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
          </FormField>
          <FormField label="Profile URL" required>
            <Input type="url" value={form.profileUrl} onChange={(e) => setForm({ ...form, profileUrl: e.target.value })} placeholder="https://…" required />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Visible">
              <select value={form.isActive ? 'true' : 'false'} onChange={(e) => setForm({ ...form, isActive: e.target.value === 'true' })} className="input-base">
                <option value="true">Visible on site</option>
                <option value="false">Hidden</option>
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
