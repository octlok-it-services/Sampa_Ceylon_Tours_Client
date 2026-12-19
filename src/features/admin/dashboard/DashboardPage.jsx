import { useQuery } from '@tanstack/react-query';
import { api } from '../../../config/api.js';
import { Spinner } from '../../../components/ui/Spinner.jsx';

function StatCard({ label, value, accent }) {
  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-cream-200">
      <div className="text-xs uppercase tracking-wider text-charcoal-400 mb-2">{label}</div>
      <div className={'text-3xl font-display ' + (accent || 'text-forest-700')}>{value}</div>
    </div>
  );
}

export default function DashboardPage() {
  const q = useQuery({
    queryKey: ['admin', 'dashboard', 'stats'],
    queryFn: async () => (await api.get('/admin/dashboard/stats')).data.data,
    refetchInterval: 30000,
  });

  if (q.isLoading) return <Spinner />;
  if (q.isError) return <div className="text-red-600">Failed to load dashboard stats.</div>;
  const s = q.data || {};

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Bookings" value={s.totalBookings || 0} />
        <StatCard label="New Requests" value={s.newRequests || 0} accent="text-earth-600" />
        <StatCard label="Pending Quotations" value={s.pendingQuotations || 0} />
        <StatCard label="Confirmed" value={s.confirmedBookings || 0} />
        <StatCard label="Upcoming Trips" value={s.upcomingTrips || 0} />
        <StatCard label="Completed" value={s.completedTrips || 0} />
        <StatCard label="Revenue (30d, LKR)" value={(s.monthlyRevenueLkr || 0).toLocaleString()} accent="text-forest-600" />
        <StatCard label="Unread Notifications" value={s.unreadNotifications || 0} />
      </div>

      <div className="bg-white rounded-2xl p-6 border border-cream-200">
        <h3 className="text-lg font-display text-forest-700 mb-2">More admin features coming soon</h3>
        <p className="text-sm text-charcoal-500">
          The booking management, tour editor, gallery uploader, and settings pages will be built in the next steps.
        </p>
      </div>
    </div>
  );
}
