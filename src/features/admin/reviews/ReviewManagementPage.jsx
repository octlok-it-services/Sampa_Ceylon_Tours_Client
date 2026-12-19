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
import { formatDate } from '../../../utils/format.js';

const SOURCES = ['direct','tripadvisor','getyourguide','viator','airbnb','google','other'];
const EMPTY = {
  customerName: '', customerCountry: '', rating: 5, reviewText: '',
  source: 'direct', sourceUrl: '', reviewDate: '', isPublished: true, isFeatured: false, sortOrder: 0,
};

export default function ReviewManagementPage() {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const q = useQuery({
    queryKey: ['admin', 'reviews'],
    queryFn: async () => (await api.get('/admin/reviews')).data.data,
  });

  function openCreate() { setForm(EMPTY); setError(''); setEditing('new'); }
  function openEdit(r) {
    setForm({
      customerName: r.customerName,
      customerCountry: r.customerCountry || '',
      rating: r.rating,
      reviewText: r.reviewText,
      source: r.source,
      sourceUrl: r.sourceUrl || '',
      reviewDate: r.reviewDate || '',
      isPublished: r.isPublished,
      isFeatured: r.isFeatured,
      sortOrder: r.sortOrder,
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
        customerName: form.customerName,
        customerCountry: form.customerCountry || null,
        rating: Number(form.rating),
        reviewText: form.reviewText,
        source: form.source,
        sourceUrl: form.sourceUrl || null,
        reviewDate: form.reviewDate || null,
        isPublished: form.isPublished,
        isFeatured: form.isFeatured,
        sortOrder: form.sortOrder,
      };
      if (editing === 'new') await api.post('/admin/reviews', payload);
      else await api.put('/admin/reviews/' + editing.id, payload);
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
      await api.delete('/admin/reviews/' + r.id);
      await q.refetch();
    } catch { alert('Delete failed'); }
  }

  return (
    <div>
      <AdminHeader
        title="Reviews"
        subtitle="Add genuine reviews only. External platform reviews must link to their source."
        action={<Button onClick={openCreate} className="!py-2">+ Add review</Button>}
      />

      <div className="bg-white rounded-2xl border border-cream-200 overflow-hidden">
        <AdminTable
          columns={[
            { key: 'customerName', label: 'Customer', render: (r) => (
              <div>
                <div className="font-medium text-forest-700">{r.customerName}</div>
                <div className="text-xs text-charcoal-400">{r.customerCountry || '—'}</div>
              </div>
            )},
            { key: 'rating', label: 'Rating', align: 'center', render: (r) => (
              <span className="text-earth-500 text-sm">{'★'.repeat(r.rating)}<span className="text-cream-300">{'★'.repeat(5 - r.rating)}</span></span>
            )},
            { key: 'source', label: 'Source', align: 'center', render: (r) => (
              <span className="text-xs px-2 py-0.5 rounded-full bg-cream-100 text-charcoal-600 capitalize">{r.source}</span>
            )},
            { key: 'reviewText', label: 'Review', render: (r) => (
              <span className="text-xs text-charcoal-500 line-clamp-2 max-w-xs">{r.reviewText}</span>
            )},
            { key: 'flags', label: 'Status', align: 'center', render: (r) => (
              <div className="flex flex-col gap-0.5">
                <span className={'text-[10px] px-1.5 py-0.5 rounded-full ' + (r.isPublished ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500')}>
                  {r.isPublished ? 'Published' : 'Hidden'}
                </span>
                {r.isFeatured && <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-earth-200 text-earth-700">Featured</span>}
              </div>
            )},
            { key: 'reviewDate', label: 'Date', align: 'right', render: (r) => <span className="text-xs text-charcoal-400">{formatDate(r.reviewDate) || '—'}</span> },
          ]}
          rows={q.data}
          loading={q.isLoading}
          actions={(r) => (
            <div className="flex gap-2 justify-end">
              <button onClick={() => openEdit(r)} className="text-xs text-forest-600 hover:underline">Edit</button>
              <ConfirmButton onConfirm={() => remove(r)} message="Delete this review?" className="text-xs text-red-600 hover:underline">Delete</ConfirmButton>
            </div>
          )}
        />
      </div>

      <AdminModal open={!!editing} onClose={close} title={editing === 'new' ? 'New review' : 'Edit review'} width="max-w-2xl">
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Customer name" required>
              <Input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} required />
            </FormField>
            <FormField label="Country">
              <Input value={form.customerCountry} onChange={(e) => setForm({ ...form, customerCountry: e.target.value })} />
            </FormField>
          </div>
          <FormField label="Rating" required>
            <div className="flex gap-1">
              {[1,2,3,4,5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setForm({ ...form, rating: n })}
                  className={'text-2xl ' + (n <= form.rating ? 'text-earth-500' : 'text-cream-300')}
                >
                  ★
                </button>
              ))}
            </div>
          </FormField>
          <FormField label="Review text" required hint="Minimum 5 characters.">
            <textarea
              value={form.reviewText}
              onChange={(e) => setForm({ ...form, reviewText: e.target.value })}
              rows={5}
              className="input-base resize-y"
              required
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Source">
              <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} className="input-base">
                {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </FormField>
            <FormField label="Review date">
              <Input type="date" value={form.reviewDate} onChange={(e) => setForm({ ...form, reviewDate: e.target.value })} />
            </FormField>
          </div>
          {form.source !== 'direct' && (
            <FormField label="Source URL" hint="Required for external platform reviews.">
              <Input type="url" value={form.sourceUrl} onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })} placeholder="https://…" />
            </FormField>
          )}
          <div className="grid grid-cols-3 gap-3">
            <FormField label="Published">
              <select value={form.isPublished ? 'true' : 'false'} onChange={(e) => setForm({ ...form, isPublished: e.target.value === 'true' })} className="input-base">
                <option value="true">Yes</option>
                <option value="false">No</option>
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
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={close}>Cancel</Button>
            <Button type="submit" loading={saving}>Save</Button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
