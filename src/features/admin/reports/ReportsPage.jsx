import { useQuery } from '@tanstack/react-query';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { api } from '../../../config/api.js';
import { AdminHeader } from '../../../components/admin/AdminHeader.jsx';
import { formatLkr } from '../../../utils/format.js';

const PIE_COLORS = ['#2e5c3f', '#5f916e', '#d4b483', '#a17f4a', '#8aaf93', '#b3cbb9'];

function ChartCard({ title, subtitle, loading, error, children, height = 300 }) {
  return (
    <div className="bg-white rounded-2xl border border-cream-200 p-6">
      <div className="mb-4">
        <h3 className="text-lg font-display text-forest-700">{title}</h3>
        {subtitle && <p className="text-xs text-charcoal-400 mt-0.5">{subtitle}</p>}
      </div>
      {loading && (
        <div style={{ height }} className="flex items-center justify-center text-charcoal-400 text-sm">
          Loading…
        </div>
      )}
      {error && (
        <div style={{ height }} className="flex items-center justify-center text-red-500 text-sm">
          Failed to load data
        </div>
      )}
      {!loading && !error && (
        <div style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            {children}
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export default function ReportsPage() {
  const revenueQ = useQuery({
    queryKey: ['reports', 'revenue'],
    queryFn: async () => (await api.get('/admin/reports/monthly-revenue', { params: { months: 12 } })).data.data,
    refetchInterval: 60000,
  });
  const countriesQ = useQuery({
    queryKey: ['reports', 'countries'],
    queryFn: async () => (await api.get('/admin/reports/customers-by-country')).data.data,
    refetchInterval: 60000,
  });
  const destsQ = useQuery({
    queryKey: ['reports', 'destinations'],
    queryFn: async () => (await api.get('/admin/reports/popular-destinations')).data.data,
    refetchInterval: 60000,
  });
  const actsQ = useQuery({
    queryKey: ['reports', 'activities'],
    queryFn: async () => (await api.get('/admin/reports/popular-activities')).data.data,
    refetchInterval: 60000,
  });
  const sourcesQ = useQuery({
    queryKey: ['reports', 'sources'],
    queryFn: async () => (await api.get('/admin/reports/booking-sources')).data.data,
    refetchInterval: 60000,
  });

  const revenue = revenueQ.data || [];
  const countries = (countriesQ.data || []).slice(0, 10);
  const destinations = (destsQ.data || []).slice(0, 10);
  const activities = (actsQ.data || []).slice(0, 10);
  const sources = sourcesQ.data || [];

  const totalRevenue = revenue.reduce((sum, r) => sum + (r.revenueLkr || 0), 0);
  const totalBookings = revenue.reduce((sum, r) => sum + (r.bookings || 0), 0);

  return (
    <div>
      <AdminHeader
        title="Reports & Analytics"
        subtitle="Auto-refreshes every 60 seconds. Data updates live as bookings change."
      />

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-cream-200 p-6">
          <div className="text-xs uppercase tracking-wider text-charcoal-400 mb-1">Revenue (last 12 months)</div>
          <div className="text-2xl font-display text-forest-700">{formatLkr(totalRevenue)}</div>
        </div>
        <div className="bg-white rounded-2xl border border-cream-200 p-6">
          <div className="text-xs uppercase tracking-wider text-charcoal-400 mb-1">Bookings (last 12 months)</div>
          <div className="text-2xl font-display text-forest-700">{totalBookings}</div>
        </div>
        <div className="bg-white rounded-2xl border border-cream-200 p-6">
          <div className="text-xs uppercase tracking-wider text-charcoal-400 mb-1">Countries represented</div>
          <div className="text-2xl font-display text-forest-700">{countries.length}</div>
        </div>
      </div>

      {/* Revenue chart */}
      <div className="mb-6">
        <ChartCard
          title="Monthly Revenue"
          subtitle="Completed and paid bookings over the last 12 months"
          loading={revenueQ.isLoading}
          error={revenueQ.isError}
          height={320}
        >
          <LineChart data={revenue} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f5ede0" />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b6b6b' }} />
            <YAxis
              tick={{ fontSize: 11, fill: '#6b6b6b' }}
              tickFormatter={(v) => (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v)}
            />
            <Tooltip
              contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #f5ede0' }}
              formatter={(v) => 'LKR ' + Number(v).toLocaleString()}
            />
            <Line
              type="monotone"
              dataKey="revenueLkr"
              stroke="#2e5c3f"
              strokeWidth={2.5}
              dot={{ fill: '#2e5c3f', r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ChartCard>
      </div>

      {/* Two charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <ChartCard
          title="Popular Destinations"
          subtitle="How often each destination appears in custom trips"
          loading={destsQ.isLoading}
          error={destsQ.isError}
        >
          <BarChart data={destinations} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f5ede0" />
            <XAxis type="number" tick={{ fontSize: 11, fill: '#6b6b6b' }} />
            <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#6b6b6b' }} width={100} />
            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #f5ede0' }} />
            <Bar dataKey="requests" fill="#5f916e" radius={[0, 6, 6, 0]} />
          </BarChart>
        </ChartCard>

        <ChartCard
          title="Customers by Country"
          subtitle="Where your travelers come from"
          loading={countriesQ.isLoading}
          error={countriesQ.isError}
        >
          <BarChart data={countries} margin={{ top: 5, right: 20, left: 10, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f5ede0" />
            <XAxis
              dataKey="country"
              tick={{ fontSize: 10, fill: '#6b6b6b' }}
              angle={-45}
              textAnchor="end"
              height={60}
              interval={0}
            />
            <YAxis tick={{ fontSize: 11, fill: '#6b6b6b' }} />
            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #f5ede0' }} />
            <Bar dataKey="bookings" fill="#d4b483" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ChartCard>
      </div>

      {/* Two charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          title="Popular Activities"
          subtitle="Most-requested activities in custom trips"
          loading={actsQ.isLoading}
          error={actsQ.isError}
        >
          <BarChart data={activities} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f5ede0" />
            <XAxis type="number" tick={{ fontSize: 11, fill: '#6b6b6b' }} />
            <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#6b6b6b' }} width={120} />
            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #f5ede0' }} />
            <Bar dataKey="requests" fill="#a17f4a" radius={[0, 6, 6, 0]} />
          </BarChart>
        </ChartCard>

        <ChartCard
          title="Booking Types"
          subtitle="Fixed tours vs customized trips"
          loading={sourcesQ.isLoading}
          error={sourcesQ.isError}
        >
          <PieChart>
            <Pie
              data={sources.map((s) => ({ ...s, label: s.type === 'customized_trip' ? 'Custom trips' : 'Fixed tours' }))}
              dataKey="count"
              nameKey="label"
              cx="50%"
              cy="50%"
              outerRadius={100}
              innerRadius={50}
              paddingAngle={4}
              label={(entry) => entry.label + ' (' + entry.count + ')'}
              labelLine={{ stroke: '#6b6b6b' }}
            >
              {sources.map((_, i) => (
                <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #f5ede0' }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
          </PieChart>
        </ChartCard>
      </div>

      <p className="text-xs text-charcoal-400 text-center mt-8">
        All data reflects completed, paid, and partial bookings. Anonymous draft bookings are excluded.
      </p>
    </div>
  );
}
