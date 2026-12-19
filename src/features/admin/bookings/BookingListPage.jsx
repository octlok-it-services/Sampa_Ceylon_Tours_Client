import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../config/api.js';
import { Spinner } from '../../../components/ui/Spinner.jsx';
import { Input } from '../../../components/ui/Input.jsx';
import { BookingTable } from './components/BookingTable.jsx';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'new_request', label: 'New Request' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'quotation_sent', label: 'Quotation Sent' },
  { value: 'awaiting_customer_approval', label: 'Awaiting Approval' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'payment_pending', label: 'Payment Pending' },
  { value: 'partially_paid', label: 'Partially Paid' },
  { value: 'fully_paid', label: 'Fully Paid' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'rejected', label: 'Rejected' },
];

export default function BookingListPage() {
  const [filters, setFilters] = useState({ status: '', search: '', bookingType: '' });
  const [page, setPage] = useState(1);

  const q = useQuery({
    queryKey: ['admin', 'bookings', filters, page],
    queryFn: async () => {
      const params = { page, limit: 25 };
      if (filters.status) params.status = filters.status;
      if (filters.search) params.search = filters.search;
      if (filters.bookingType) params.bookingType = filters.bookingType;
      const r = await api.get('/admin/bookings', { params });
      return r.data;
    },
    refetchInterval: 20000,
  });

  const items = (q.data && q.data.data) || [];
  const meta = (q.data && q.data.meta) || { total: 0, page: 1, pageCount: 1 };

  function updateFilter(k, v) {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-display text-forest-700">All Bookings</h3>
          <p className="text-sm text-charcoal-400">{meta.total} total · auto-refresh every 20s</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-cream-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2">
            <Input
              placeholder="Search by reference, name, or email…"
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
            />
          </div>
          <select value={filters.status} onChange={(e) => updateFilter('status', e.target.value)} className="input-base">
            {STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <select value={filters.bookingType} onChange={(e) => updateFilter('bookingType', e.target.value)} className="input-base">
            <option value="">All types</option>
            <option value="customized_trip">Customized trip</option>
            <option value="fixed_tour">Fixed tour</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-cream-200 overflow-hidden">
        {q.isLoading && <Spinner />}
        {!q.isLoading && <BookingTable bookings={items} />}
        {meta.pageCount > 1 && (
          <div className="flex items-center justify-between border-t border-cream-200 px-4 py-3 text-sm">
            <div className="text-charcoal-400">Page {meta.page} of {meta.pageCount}</div>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={meta.page === 1}
                className="px-3 py-1 rounded-md border border-cream-300 hover:bg-cream-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Prev
              </button>
              <button
                onClick={() => setPage((p) => Math.min(meta.pageCount, p + 1))}
                disabled={meta.page === meta.pageCount}
                className="px-3 py-1 rounded-md border border-cream-300 hover:bg-cream-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
