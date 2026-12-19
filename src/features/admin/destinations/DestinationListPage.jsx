import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../config/api.js';
import { AdminHeader } from '../../../components/admin/AdminHeader.jsx';
import { AdminTable } from '../../../components/admin/AdminTable.jsx';
import { AdminModal } from '../../../components/admin/AdminModal.jsx';
import { FormField } from '../../../components/admin/FormField.jsx';
import { ConfirmButton } from '../../../components/admin/ConfirmButton.jsx';
import { FileUploader } from '../../../components/admin/FileUploader.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { Input } from '../../../components/ui/Input.jsx';

const DIFFICULTIES = ['Easy', 'Moderate', 'Challenging'];

const EMPTY = {
  name: '', slug: '', shortDescription: '', description: '', region: '', category: '',
  latitude: '', longitude: '', estimatedVisitMinutes: '', openingHours: '',
  entranceFeeLkr: '', entranceFeeNotes: '', difficulty: '', travelNotes: '',
  mainImageUrl: '', isPublished: true, isFeatured: false, sortOrder: 0,
};

export default function DestinationListPage() {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const q = useQuery({
    queryKey: ['admin', 'destinations'],
    queryFn: async () => (await api.get('/admin/destinations')).data.data,
  });

  function openCreate() { setForm(EMPTY); setError(''); setEditing('new'); }
  function openEdit(d) {
    setForm({
      name: d.name, slug: d.slug, shortDescription: d.shortDescription || '',
      description: d.description || '', region: d.region || '', category: d.category || '',
      latitude: d.latitude ?? '', longitude: d.longitude ?? '',
      estimatedVisitMinutes: d.estimatedVisitMinutes ?? '', openingHours: d.openingHours || '',
      entranceFeeLkr: d.entranceFeeLkr ?? '', entranceFeeNotes: d.entranceFeeNotes || '',
      difficulty: d.difficulty || '', travelNotes: d.travelNotes || '',
      mainImageUrl: d.mainImageUrl || '', isPublished: d.isPublished, isFeatured: d.isFeatured,
      sortOrder: d.sortOrder,
    });
    setError('');
    setEditing(d);
  }
  function close() { setEditing(null); setError(''); }

  function payload() {
    return {
      name: form.name,
      slug: form.slug || null,
      shortDescription: form.shortDescription || null,
      description: form.description || null,
      region: form.region || null,
      category: form.category || null,
      latitude: form.latitude === '' ? null : Number(form.latitude),
      longitude: form.longitude === '' ? null : Number(form.longitude),
      estimatedVisitMinutes: form.estimatedVisitMinutes === '' ? null : Number(form.estimatedVisitMinutes),
      openingHours: form.openingHours || null,
      entranceFeeLkr: form.entranceFeeLkr === '' ? null : Number(form.entranceFeeLkr),
      entranceFeeNotes: form.entranceFeeNotes || null,
      difficulty: form.difficulty || null,
      travelNotes: form.travelNotes || null,
      mainImageUrl: form.mainImageUrl || null,
      isPublished: form.isPublished,
      isFeatured: form.isFeatured,
      sortOrder: form.sortOrder,
    };
  }

  async function save(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const p = payload();
      if (editing === 'new') await api.post('/admin/destinations', p);
      else await api.put('/admin/destinations/' + editing.id, p);
      await q.refetch();
      close();
    } catch (err) {
      setError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function remove(d) {
    try {
      await api.delete('/admin/destinations/' + d.id);
      await q.refetch();
    } catch { alert('Delete failed'); }
  }

  return (
    <div>
      <AdminHeader
        title="Destinations"
        subtitle="Places travelers can visit. Shown in the trip builder, tour pages, and destination listings."
        action={<Button onClick={openCreate} className="!py-2">+ Add destination</Button>}
      />

      <div className="bg-white rounded-2xl border border-cream-200 overflow-hidden">
        <AdminTable
          columns={[
            { key: 'name', label: 'Name', render: (d) => (
              <div className="flex items-center gap-3">
                {d.mainImageUrl ? (
                  <img src={d.mainImageUrl} alt="" className="w-10 h-10 rounded object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded bg-cream-200 flex items-center justify-center text-xs text-charcoal-400">{d.name.charAt(0)}</div>
                )}
                <div>
                  <div className="font-medium text-forest-700">{d.name}</div>
                  <div className="text-xs text-charcoal-400">{d.slug}</div>
                </div>
              </div>
            )},
            { key: 'region', label: 'Region', render: (d) => <span className="text-xs text-charcoal-500">{d.region || '—'}</span> },
            { key: 'category', label: 'Category', render: (d) => <span className="text-xs text-charcoal-500">{d.category || '—'}</span> },
            { key: 'fee', label: 'Entrance', align: 'right', render: (d) => (
              <span className="text-xs">{d.entranceFeeLkr !== null ? 'LKR ' + d.entranceFeeLkr : '—'}</span>
            )},
            { key: 'flags', label: 'Status', align: 'center', render: (d) => (
              <div className="flex flex-col gap-0.5">
                <span className={'text-[10px] px-1.5 py-0.5 rounded-full ' + (d.isPublished ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500')}>
                  {d.isPublished ? 'Published' : 'Draft'}
                </span>
                {d.isFeatured && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-earth-200 text-earth-700">Featured</span>}
              </div>
            )},
          ]}
          rows={q.data}
          loading={q.isLoading}
          actions={(d) => (
            <div className="flex gap-2 justify-end">
              <button onClick={() => openEdit(d)} className="text-xs text-forest-600 hover:underline">Edit</button>
              <ConfirmButton onConfirm={() => remove(d)} message={'Delete "' + d.name + '"? This also removes it from tours.'} className="text-xs text-red-600 hover:underline">Delete</ConfirmButton>
            </div>
          )}
        />
      </div>

      <AdminModal open={!!editing} onClose={close} title={editing === 'new' ? 'New destination' : 'Edit ' + (editing && editing.name)} width="max-w-3xl">
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Name" required>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </FormField>
            <FormField label="Slug" hint="Leave blank to auto-generate.">
              <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto" />
            </FormField>
          </div>

          <FormField label="Short description" hint="Shown on cards and listings.">
            <Input value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} />
          </FormField>

          <FormField label="Full description">
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={5} className="input-base resize-y" />
          </FormField>

          <FormField label="Main image">
            <FileUploader
              uploadType="destination-image"
              value={form.mainImageUrl}
              onChange={(url) => setForm({ ...form, mainImageUrl: url })}
              label="Upload main image"
            />
          </FormField>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <FormField label="Region">
              <Input value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} placeholder="Central" />
            </FormField>
            <FormField label="Category">
              <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Cultural" />
            </FormField>
            <FormField label="Difficulty">
              <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })} className="input-base">
                <option value="">—</option>
                {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Latitude">
              <Input type="number" step="0.0000001" value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} />
            </FormField>
            <FormField label="Longitude">
              <Input type="number" step="0.0000001" value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} />
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Visit duration (minutes)">
              <Input type="number" min="0" value={form.estimatedVisitMinutes} onChange={(e) => setForm({ ...form, estimatedVisitMinutes: e.target.value })} />
            </FormField>
            <FormField label="Opening hours">
              <Input value={form.openingHours} onChange={(e) => setForm({ ...form, openingHours: e.target.value })} placeholder="6 AM - 6 PM" />
            </FormField>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Entrance fee (LKR)" hint="Leave blank if unknown.">
              <Input type="number" min="0" step="0.01" value={form.entranceFeeLkr} onChange={(e) => setForm({ ...form, entranceFeeLkr: e.target.value })} />
            </FormField>
            <FormField label="Fee notes">
              <Input value={form.entranceFeeNotes} onChange={(e) => setForm({ ...form, entranceFeeNotes: e.target.value })} placeholder="Includes tower access" />
            </FormField>
          </div>

          <FormField label="Travel notes">
            <textarea value={form.travelNotes} onChange={(e) => setForm({ ...form, travelNotes: e.target.value })} rows={3} className="input-base resize-y" />
          </FormField>

          <div className="grid grid-cols-3 gap-3">
            <FormField label="Status">
              <select value={form.isPublished ? 'true' : 'false'} onChange={(e) => setForm({ ...form, isPublished: e.target.value === 'true' })} className="input-base">
                <option value="true">Published</option>
                <option value="false">Draft</option>
              </select>
            </FormField>
            <FormField label="Featured">
              <select value={form.isFeatured ? 'true' : 'false'} onChange={(e) => setForm({ ...form, isFeatured: e.target.value === 'true' })} className="input-base">
                <option value="false">No</option>
                <option value="true">Yes</option>
              </select>
            </FormField>
            <FormField label="Sort order">
              <Input type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: parseInt(e.target.value, 10) || 0 })} />
            </FormField>
          </div>

          {error && <div className="text-sm text-red-600">{error}</div>}

          <div className="flex justify-end gap-2 pt-2 border-t border-cream-200">
            <Button type="button" variant="secondary" onClick={close}>Cancel</Button>
            <Button type="submit" loading={saving}>Save destination</Button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
