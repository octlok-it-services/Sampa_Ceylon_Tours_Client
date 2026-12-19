import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../config/api.js';
import { AdminHeader } from '../../../components/admin/AdminHeader.jsx';
import { AdminModal } from '../../../components/admin/AdminModal.jsx';
import { FormField } from '../../../components/admin/FormField.jsx';
import { ConfirmButton } from '../../../components/admin/ConfirmButton.jsx';
import { FileUploader } from '../../../components/admin/FileUploader.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { Input } from '../../../components/ui/Input.jsx';

const CATEGORIES = ['Cultural', 'Nature', 'Adventure', 'Historical', 'Beach', 'Wildlife', 'Food', 'People', 'Other'];

const EMPTY = {
  title: '', description: '', imageUrl: '', mediaType: 'image', category: '',
  altText: '', isPublished: true, isFeatured: false, sortOrder: 0,
};

export default function GalleryManagementPage() {
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const q = useQuery({
    queryKey: ['admin', 'gallery'],
    queryFn: async () => (await api.get('/admin/gallery')).data.data,
  });

  function openCreate() { setForm(EMPTY); setError(''); setEditing('new'); }
  function openEdit(g) {
    setForm({
      title: g.title || '', description: g.description || '', imageUrl: g.imageUrl,
      mediaType: g.mediaType, category: g.category || '', altText: g.altText || '',
      isPublished: g.isPublished, isFeatured: g.isFeatured, sortOrder: g.sortOrder,
    });
    setError('');
    setEditing(g);
  }
  function close() { setEditing(null); setError(''); }

  async function save(e) {
    e.preventDefault();
    if (!form.imageUrl) { setError('Please upload an image or video.'); return; }
    setError('');
    setSaving(true);
    try {
      const p = {
        title: form.title || null,
        description: form.description || null,
        imageUrl: form.imageUrl,
        mediaType: form.mediaType,
        category: form.category || null,
        altText: form.altText || null,
        isPublished: form.isPublished,
        isFeatured: form.isFeatured,
        sortOrder: form.sortOrder,
      };
      if (editing === 'new') await api.post('/admin/gallery', p);
      else await api.put('/admin/gallery/' + editing.id, p);
      await q.refetch();
      close();
    } catch (err) {
      setError((err.response && err.response.data && err.response.data.error && err.response.data.error.message) || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function toggleFlag(g, field) {
    try {
      await api.put('/admin/gallery/' + g.id, { [field]: !g[field] });
      await q.refetch();
    } catch { alert('Failed'); }
  }

  async function remove(g) {
    try {
      await api.delete('/admin/gallery/' + g.id);
      await q.refetch();
    } catch { alert('Delete failed'); }
  }

  const items = q.data || [];

  return (
    <div>
      <AdminHeader
        title="Gallery"
        subtitle="Photos and videos shown on the public gallery page."
        action={<Button onClick={openCreate} className="!py-2">+ Add media</Button>}
      />

      {q.isLoading && <div className="p-8 text-center text-charcoal-400">Loading…</div>}

      {!q.isLoading && items.length === 0 && (
        <div className="bg-white rounded-2xl border border-cream-200 p-12 text-center text-charcoal-400">
          No gallery items yet. Click "Add media" to upload your first one.
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {items.map((g) => (
          <div key={g.id} className="bg-white rounded-2xl border border-cream-200 overflow-hidden group">
            <div className="aspect-square bg-cream-100 relative">
              {g.mediaType === 'video' ? (
                <video src={g.imageUrl} className="w-full h-full object-cover" muted />
              ) : (
                <img src={g.imageUrl} alt={g.altText || g.title || ''} className="w-full h-full object-cover" />
              )}
              <div className="absolute top-2 left-2 flex flex-col gap-1">
                {!g.isPublished && <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-700/80 text-white">Draft</span>}
                {g.isFeatured && <span className="text-[10px] px-1.5 py-0.5 rounded bg-earth-500 text-forest-900 font-semibold">Featured</span>}
              </div>
            </div>
            <div className="p-3">
              <div className="text-sm font-medium text-forest-700 line-clamp-1">{g.title || '(untitled)'}</div>
              <div className="text-xs text-charcoal-400 mb-2">{g.category || 'Uncategorized'}</div>
              <div className="flex flex-wrap gap-1.5 text-[10px]">
                <button onClick={() => toggleFlag(g, 'isPublished')} className="px-2 py-0.5 rounded border border-cream-300 hover:bg-cream-50">
                  {g.isPublished ? 'Hide' : 'Publish'}
                </button>
                <button onClick={() => toggleFlag(g, 'isFeatured')} className="px-2 py-0.5 rounded border border-cream-300 hover:bg-cream-50">
                  {g.isFeatured ? 'Unfeature' : 'Feature'}
                </button>
                <button onClick={() => openEdit(g)} className="px-2 py-0.5 rounded border border-cream-300 hover:bg-cream-50">Edit</button>
                <ConfirmButton onConfirm={() => remove(g)} message="Delete this item?" className="px-2 py-0.5 rounded border border-red-200 text-red-600 hover:bg-red-50">Delete</ConfirmButton>
              </div>
            </div>
          </div>
        ))}
      </div>

      <AdminModal open={!!editing} onClose={close} title={editing === 'new' ? 'Add gallery item' : 'Edit gallery item'} width="max-w-2xl">
        <form onSubmit={save} className="space-y-4">
          <FormField label="Media file" required hint="JPG, PNG, WebP, MP4, or WebM.">
            <FileUploader
              uploadType="gallery-media"
              value={form.imageUrl}
              onChange={(url) => {
                const isVideo = /\.(mp4|webm)$/i.test(url);
                setForm({ ...form, imageUrl: url, mediaType: isVideo ? 'video' : 'image' });
              }}
              accept="image/*,video/*"
              label="Upload image or video"
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Title">
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Optional" />
            </FormField>
            <FormField label="Category">
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-base">
                <option value="">—</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </FormField>
          </div>

          <FormField label="Description">
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className="input-base resize-y" />
          </FormField>

          <FormField label="Alt text" hint="For accessibility and SEO.">
            <Input value={form.altText} onChange={(e) => setForm({ ...form, altText: e.target.value })} />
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
            <Button type="submit" loading={saving}>Save</Button>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
