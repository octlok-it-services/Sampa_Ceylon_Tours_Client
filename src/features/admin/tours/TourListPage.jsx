import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../../config/api.js';
import { AdminHeader } from '../../../components/admin/AdminHeader.jsx';
import { AdminTable } from '../../../components/admin/AdminTable.jsx';
import { ConfirmButton } from '../../../components/admin/ConfirmButton.jsx';
import { Button } from '../../../components/ui/Button.jsx';
import { formatLkr } from '../../../utils/format.js';

export default function TourListPage() {
  const navigate = useNavigate();

  const q = useQuery({
    queryKey: ['admin', 'tours'],
    queryFn: async () => (await api.get('/admin/tours')).data.data,
  });

  async function remove(t) {
    try {
      await api.delete('/admin/tours/' + t.id);
      await q.refetch();
    } catch { alert('Delete failed'); }
  }

  async function togglePublish(t) {
    try {
      await api.put('/admin/tours/' + t.id, { isPublished: !t.isPublished });
      await q.refetch();
    } catch { alert('Update failed'); }
  }

  async function toggleFeature(t) {
    try {
      await api.put('/admin/tours/' + t.id, { isFeatured: !t.isFeatured });
      await q.refetch();
    } catch { alert('Update failed'); }
  }

  return (
    <div>
      <AdminHeader
        title="Tours"
        subtitle="Fixed tour products shown on the Tours page and homepage."
        action={<Button onClick={() => navigate('/admin/tours/new')} className="!py-2">+ New tour</Button>}
      />

      <div className="bg-white rounded-2xl border border-cream-200 overflow-hidden">
        <AdminTable
          columns={[
            { key: 'title', label: 'Title', render: (t) => (
              <div className="flex items-center gap-3">
                {t.mainImageUrl ? (
                  <img src={t.mainImageUrl} alt="" className="w-12 h-10 rounded object-cover" />
                ) : (
                  <div className="w-12 h-10 rounded bg-cream-200 flex items-center justify-center text-xs text-charcoal-400">{t.title.charAt(0)}</div>
                )}
                <div className="min-w-0">
                  <div className="font-medium text-forest-700 truncate">{t.title}</div>
                  <div className="text-xs text-charcoal-400 font-mono truncate">{t.slug}</div>
                </div>
              </div>
            )},
            { key: 'category', label: 'Category', render: (t) => <span className="text-xs text-charcoal-500">{t.category || '—'}</span> },
            { key: 'duration', label: 'Duration', align: 'center', render: (t) => (
              <span className="text-xs">{t.durationDays} day{t.durationDays === 1 ? '' : 's'}</span>
            )},
            { key: 'price', label: 'Price', align: 'right', render: (t) => (
              <span className="text-xs font-medium text-forest-700">{t.estimatedPriceLkr !== null ? '$' + Number(t.estimatedPriceLkr).toLocaleString() : '—'}</span>
            )},
            { key: 'flags', label: 'Status', align: 'center', render: (t) => (
              <div className="flex flex-col gap-0.5 items-center">
                <button
                  onClick={() => togglePublish(t)}
                  className={'text-[10px] px-1.5 py-0.5 rounded-full ' + (t.isPublished ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-gray-100 text-gray-500 hover:bg-gray-200')}
                >
                  {t.isPublished ? 'Published' : 'Draft'}
                </button>
                <button
                  onClick={() => toggleFeature(t)}
                  className={'text-[10px] px-1.5 py-0.5 rounded-full ' + (t.isFeatured ? 'bg-earth-200 text-earth-700 hover:bg-earth-300' : 'bg-cream-100 text-charcoal-400 hover:bg-cream-200')}
                >
                  {t.isFeatured ? 'Featured' : 'Not featured'}
                </button>
              </div>
            )},
          ]}
          rows={q.data}
          loading={q.isLoading}
          emptyMessage="No tours yet. Click 'New tour' to create your first one."
          actions={(t) => (
            <div className="flex gap-2 justify-end">
              <Link to={'/admin/tours/' + t.id + '/edit'} className="text-xs text-forest-600 hover:underline">Edit</Link>
              <ConfirmButton
                onConfirm={() => remove(t)}
                message={'Delete "' + t.title + '"? This removes it from the site.'}
                className="text-xs text-red-600 hover:underline"
              >
                Delete
              </ConfirmButton>
            </div>
          )}
        />
      </div>
    </div>
  );
}
