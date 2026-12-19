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
import { FileUploader } from '../../../components/admin/FileUploader.jsx';

const EMPTY = { name: '', note: '', emoji: '', isActive: true, sortOrder: 0 };
const EMPTY_PLACE = { name: '', note: '', emoji: '', imageUrl: '', linkedDestinationId: '', isActive: true, sortOrder: 0 };

export default function StartingLocationsPage() {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [placesFor, setPlacesFor] = useState(null);
  const [placeForm, setPlaceForm] = useState(EMPTY_PLACE);
  const [editingPlace, setEditingPlace] = useState(null);
  const [placeSaving, setPlaceSaving] = useState(false);
  const [placeError, setPlaceError] = useState('');

  const q = useQuery({
    queryKey: ['admin', 'starting-locations'],
    queryFn: async () => (await api.get('/admin/starting-locations')).data.data,
  });

  const pq = useQuery({
    queryKey: ['admin', 'location-places', placesFor ? placesFor.id : 0],
    queryFn: async () => (await api.get('/admin/starting-location-places', { params: { locationId: placesFor.id } })).data.data,
    enabled: !!placesFor,
  });

  function openCreate() { setForm(EMPTY); setError(''); setEditing('new'); }
  function openEdit(t) {
    setForm({
      name: t.name, note: t.note || '', emoji: t.emoji || '',
      isActive: t.isActive, sortOrder: t.sortOrder,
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
        note: form.note || null,
        emoji: form.emoji || null,
        isActive: form.isActive,
        sortOrder: form.sortOrder,
      };
      if (editing === 'new') await api.post('/admin/starting-locations', payload);
      else await api.put('/admin/starting-locations/' + editing.id, payload);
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
      await api.delete('/admin/starting-locations/' + t.id);
      await q.refetch();
    } catch { alert('Delete failed'); }
  }

  const dq = useQuery({
    queryKey: ['admin', 'destinations'],
    queryFn: async () => (await api.get('/admin/destinations')).data.data,
  });
  const destName = (id) => {
    const d = (dq.data || []).find((x) => x.id === id);
    return d ? d.name : '';
  };

  function openPlaces(t) {
    setPlacesFor(t);
    setPlaceForm(EMPTY_PLACE);
    setEditingPlace(null);
    setPlaceError('');
  }
  function closePlaces() { setPlacesFor(null); setEditingPlace(null); setPlaceError(''); }

  function editPlace(p) {
    setEditingPlace(p);
    setPlaceForm({
      name: p.name, note: p.note || '', emoji: p.emoji || '', imageUrl: p.imageUrl || '', linkedDestinationId: p.linkedDestinationId || '',
      isActive: p.isActive, sortOrder: p.sortOrder,
    });
    setPlaceError('');
  }

  async function savePlace(e) {
    e.preventDefault();
    setPlaceError('');
    setPlaceSaving(true);
    try {
      const payload = {
        startingLocationId: placesFor.id,
        name: placeForm.name,
        note: placeForm.note || null,
        emoji: placeForm.emoji || null,
        imageUrl: placeForm.imageUrl || null,
        linkedDestinationId: placeForm.linkedDestinationId === '' ? null : Number(placeForm.linkedDestinationId),
        isActive: placeForm.isActive,
        sortOrder: placeForm.sortOrder,
      };
      if (editingPlace) await api.put('/admin/starting-location-places/' + editingPlace.id, payload);
      else await api.post('/admin/starting-location-places', payload);
      await pq.refetch();
      await q.refetch();
      setPlaceForm(EMPTY_PLACE);
      setEditingPlace(null);
    } catch (err) {
      setPlaceError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Save failed');
    } finally {
      setPlaceSaving(false);
    }
  }

  async function removePlace(p) {
    try {
      await api.delete('/admin/starting-location-places/' + p.id);
      await pq.refetch();
      await q.refetch();
    } catch { alert('Delete failed'); }
  }

  return (
    <div>
      <AdminHeader
        title="Starting Locations"
        subtitle="The pickup cards in Trip Builder Step 1. Each location can hold its own places — open Places to manage them."
        action={<Button onClick={openCreate} className="!py-2">+ Add location</Button>}
      />

      <div className="bg-white rounded-2xl border border-cream-200 overflow-hidden">
        <AdminTable
          columns={[
            { key: 'name', label: 'Location', render: (t) => (
              <span className="font-medium text-forest-700">
                <span className="mr-2 text-lg">{t.emoji || '📍'}</span>{t.name}
              </span>
            )},
            { key: 'note', label: 'Note', render: (t) => t.note || '—' },
            { key: 'places', label: 'Places', align: 'center', render: (t) => (t.places ? t.places.length : 0) },
            { key: 'sortOrder', label: 'Order', align: 'center', render: (t) => t.sortOrder },
            { key: 'isActive', label: 'Active', align: 'center', render: (t) => (
              <span className={'text-xs px-2 py-0.5 rounded-full ' + (t.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500')}>
                {t.isActive ? 'Active' : 'Hidden'}
              </span>
            )},
          ]}
          rows={q.data}
          loading={q.isLoading}
          emptyMessage="No starting locations yet."
          actions={(t) => (
            <div className="flex gap-2 justify-end">
              <button onClick={() => openPlaces(t)} className="text-xs font-medium text-earth-600 hover:underline">Places</button>
              <button onClick={() => openEdit(t)} className="text-xs text-forest-600 hover:underline">Edit</button>
              <ConfirmButton onConfirm={() => remove(t)} message={'Delete "' + t.name + '" and all its places?'} className="text-xs text-red-600 hover:underline">Delete</ConfirmButton>
            </div>
          )}
        />
      </div>

      <AdminModal open={!!editing} onClose={close} title={editing === 'new' ? 'New starting location' : 'Edit starting location'}>
        <form onSubmit={save} className="space-y-4">
          <FormField label="Name" required hint="Exactly as travelers see it, e.g. Kandy">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Emoji" hint="One emoji for the card">
              <Input value={form.emoji} onChange={(e) => setForm({ ...form, emoji: e.target.value })} placeholder="⛰" maxLength={16} />
            </FormField>
            <FormField label="Sort order">
              <Input type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: parseInt(e.target.value, 10) || 0 })} />
            </FormField>
          </div>
          <FormField label="Note" hint="Small line under the name, e.g. Hill country capital">
            <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} maxLength={160} />
          </FormField>
          <FormField label="Status">
            <select value={form.isActive ? 'true' : 'false'} onChange={(e) => setForm({ ...form, isActive: e.target.value === 'true' })} className="input-base">
              <option value="true">Active</option>
              <option value="false">Hidden</option>
            </select>
          </FormField>
          {error && <div className="text-sm text-red-600">{error}</div>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={close}>Cancel</Button>
            <Button type="submit" loading={saving}>Save</Button>
          </div>
        </form>
      </AdminModal>

      <AdminModal open={!!placesFor} onClose={closePlaces} width="max-w-2xl" title={placesFor ? 'Places in ' + placesFor.name : 'Places'}>
        <div className="space-y-5">
          <div className="border border-cream-200 rounded-xl overflow-hidden">
            <AdminTable
              columns={[
                { key: 'name', label: 'Place', render: (p) => (
                  <span className="font-medium text-forest-700">
                    {p.imageUrl ? <img src={p.imageUrl} alt="" className="inline-block w-9 h-9 rounded-lg object-cover mr-2 align-middle" /> : <span className="mr-2">{p.emoji || '📍'}</span>}{p.name}
                  {p.linkedDestinationId ? <span className="block text-[11px] font-normal text-earth-600">On route: {destName(p.linkedDestinationId)}</span> : null}
                  </span>
                )},
                { key: 'note', label: 'Note', render: (p) => p.note || '—' },
                { key: 'sortOrder', label: 'Order', align: 'center', render: (p) => p.sortOrder },
                { key: 'isActive', label: 'Active', align: 'center', render: (p) => (
                  <span className={'text-xs px-2 py-0.5 rounded-full ' + (p.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500')}>
                    {p.isActive ? 'Active' : 'Hidden'}
                  </span>
                )},
              ]}
              rows={pq.data}
              loading={pq.isLoading}
              emptyMessage="No places yet — add the first one below."
              actions={(p) => (
                <div className="flex gap-2 justify-end">
                  <button onClick={() => editPlace(p)} className="text-xs text-forest-600 hover:underline">Edit</button>
                  <ConfirmButton onConfirm={() => removePlace(p)} message={'Delete "' + p.name + '"?'} className="text-xs text-red-600 hover:underline">Delete</ConfirmButton>
                </div>
              )}
            />
          </div>

          <form onSubmit={savePlace} className="space-y-4 border-t border-cream-200 pt-4">
            <div className="text-sm font-medium text-forest-700">{editingPlace ? 'Edit place' : 'Add a place'}</div>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Name" required>
                <Input value={placeForm.name} onChange={(e) => setPlaceForm({ ...placeForm, name: e.target.value })} required placeholder="e.g. Temple of the Tooth" />
              </FormField>
              <FormField label="Emoji">
                <Input value={placeForm.emoji} onChange={(e) => setPlaceForm({ ...placeForm, emoji: e.target.value })} placeholder="🛕" maxLength={16} />
              </FormField>
            </div>
            <FormField label="Note" hint="Small line, e.g. Sacred relic of the Buddha">
              <Input value={placeForm.note} onChange={(e) => setPlaceForm({ ...placeForm, note: e.target.value })} maxLength={160} />
            </FormField>
            <FormField label="Image" hint="A photo of this place — shown in the Trip Builder popup">
              <FileUploader uploadType="place-image" value={placeForm.imageUrl} onChange={(url) => setPlaceForm({ ...placeForm, imageUrl: url })} label="Upload image" />
            </FormField>
            <FormField label="Counts as destination" hint="Link this place to a destination and selecting it draws the route and updates the price">
              <select value={placeForm.linkedDestinationId} onChange={(e) => setPlaceForm({ ...placeForm, linkedDestinationId: e.target.value })} className="input-base">
                <option value="">None — just a place</option>
                {(dq.data || []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Sort order">
                <Input type="number" value={placeForm.sortOrder} onChange={(e) => setPlaceForm({ ...placeForm, sortOrder: parseInt(e.target.value, 10) || 0 })} />
              </FormField>
              <FormField label="Status">
                <select value={placeForm.isActive ? 'true' : 'false'} onChange={(e) => setPlaceForm({ ...placeForm, isActive: e.target.value === 'true' })} className="input-base">
                  <option value="true">Active</option>
                  <option value="false">Hidden</option>
                </select>
              </FormField>
            </div>
            {placeError && <div className="text-sm text-red-600">{placeError}</div>}
            <div className="flex justify-end gap-2 pt-1">
              {editingPlace && (
                <Button type="button" variant="secondary" onClick={() => { setEditingPlace(null); setPlaceForm(EMPTY_PLACE); }}>Cancel edit</Button>
              )}
              <Button type="submit" loading={placeSaving}>{editingPlace ? 'Save place' : 'Add place'}</Button>
            </div>
          </form>
        </div>
      </AdminModal>
    </div>
  );
}
