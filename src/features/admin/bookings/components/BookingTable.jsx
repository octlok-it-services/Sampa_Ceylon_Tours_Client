import { Link } from 'react-router-dom';
import { BookingStatusBadge } from '../../../../features/booking/components/BookingStatusBadge.jsx';
import { formatLkr, formatDate } from '../../../../utils/format.js';

export function BookingTable({ bookings }) {
  if (!bookings || bookings.length === 0) {
    return (
      <div className="p-12 text-center text-charcoal-400 text-sm">
        No bookings match your filters.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-cream-50 border-b border-cream-200">
          <tr>
            <th className="text-left px-4 py-3 text-xs uppercase tracking-wider text-charcoal-400 font-medium">Reference</th>
            <th className="text-left px-4 py-3 text-xs uppercase tracking-wider text-charcoal-400 font-medium">Customer</th>
            <th className="text-left px-4 py-3 text-xs uppercase tracking-wider text-charcoal-400 font-medium hidden md:table-cell">Type</th>
            <th className="text-left px-4 py-3 text-xs uppercase tracking-wider text-charcoal-400 font-medium hidden lg:table-cell">Date</th>
            <th className="text-left px-4 py-3 text-xs uppercase tracking-wider text-charcoal-400 font-medium">Status</th>
            <th className="text-right px-4 py-3 text-xs uppercase tracking-wider text-charcoal-400 font-medium">Total</th>
            <th className="text-right px-4 py-3"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-cream-100">
          {bookings.map((b) => (
            <tr key={b.id} className="hover:bg-cream-50 transition">
              <td className="px-4 py-3 font-mono text-xs text-forest-700 whitespace-nowrap">
                <Link to={'/admin/bookings/' + b.id} className="hover:underline">{b.reference}</Link>
              </td>
              <td className="px-4 py-3">
                <div className="font-medium text-charcoal-700">{b.customerName}</div>
                <div className="text-xs text-charcoal-400 truncate max-w-[180px]">{b.customerEmail}</div>
              </td>
              <td className="px-4 py-3 text-charcoal-500 hidden md:table-cell text-xs">
                {b.bookingType === 'customized_trip' ? 'Custom' : 'Fixed Tour'}
              </td>
              <td className="px-4 py-3 text-charcoal-500 hidden lg:table-cell text-xs whitespace-nowrap">
                {formatDate(b.preferredDate) || formatDate(b.createdAt)}
              </td>
              <td className="px-4 py-3"><BookingStatusBadge status={b.status} /></td>
              <td className="px-4 py-3 text-right whitespace-nowrap">
                <div className="text-forest-700 font-medium">
                  {formatLkr(b.totalFinalLkr !== null ? b.totalFinalLkr : b.totalEstimatedLkr)}
                </div>
                {b.totalFinalLkr !== null && (
                  <div className="text-[10px] text-charcoal-400">final</div>
                )}
              </td>
              <td className="px-4 py-3 text-right">
                <Link to={'/admin/bookings/' + b.id} className="text-forest-600 hover:underline text-xs whitespace-nowrap">
                  Open →
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
